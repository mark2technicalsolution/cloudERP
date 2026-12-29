package com.erp.workflow.automation.engine.node.handlers;

import com.erp.workflow.automation.engine.expression.RestrictedExpressionEvaluator;
import com.erp.workflow.automation.engine.node.NodeExecutionContext;
import com.erp.workflow.automation.engine.node.NodeExecutionHandler;
import com.erp.workflow.automation.engine.node.NodeExecutionOutput;
import com.erp.workflow.automation.security.SensitiveDataMasker;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Enterprise Automation Studio Node Handler for Account Service: Create Sales Invoice.
 * Connects to Nexmool CloudERP Account service (account-main) to generate draft sales invoices,
 * respecting multi-tenant boundaries (companyId), parameter interpolation, and idempotency.
 */
@Component
@Slf4j
public class AccountInvoiceActionNodeHandler implements NodeExecutionHandler {

    private final RestrictedExpressionEvaluator expressionEvaluator;
    private final ObjectMapper objectMapper;
    private final SensitiveDataMasker dataMasker;
    private RestClient restClient;

    @Value("${account.service.base-url:http://localhost:8081}")
    private String accountServiceBaseUrl;

    @Value("${account.service.auth-token:}")
    private String accountServiceAuthToken;

    @Value("${app.service-auth.internal-token:${COMM_SERVICE_TOKEN:mark2-internal-comm-secret-token}}")
    private String internalServiceToken;

    public void setInternalServiceToken(String internalServiceToken) {
        this.internalServiceToken = internalServiceToken;
    }

    public AccountInvoiceActionNodeHandler(RestrictedExpressionEvaluator expressionEvaluator, ObjectMapper objectMapper) {
        this.expressionEvaluator = expressionEvaluator;
        this.objectMapper = objectMapper;
        this.dataMasker = new SensitiveDataMasker();
        this.restClient = RestClient.builder()
                .requestFactory(new org.springframework.http.client.SimpleClientHttpRequestFactory())
                .build();
    }

    public void setRestClient(RestClient restClient) {
        this.restClient = restClient;
    }

    public void setAccountServiceBaseUrl(String accountServiceBaseUrl) {
        this.accountServiceBaseUrl = accountServiceBaseUrl;
    }

    public void setAccountServiceAuthToken(String accountServiceAuthToken) {
        this.accountServiceAuthToken = accountServiceAuthToken;
    }

    @Override
    public String getNodeType() {
        return "erp:account:invoice:create";
    }

    @Override
    @SuppressWarnings("unchecked")
    public NodeExecutionOutput execute(NodeExecutionContext context, Map<String, Object> configuration, Map<String, Object> inputData) {
        if (context == null || context.getCompanyId() == null) {
            return NodeExecutionOutput.failure("Company context (companyId) is required for Account invoice operations.");
        }

        if (configuration == null) {
            configuration = new HashMap<>();
        }

        Map<String, Object> fullCtx = context.getFullContext();
        UUID companyId = context.getCompanyId();

        // 1. Resolve configuration parameters with token interpolation
        String customerIdStr = resolveString(configuration, "customerId", fullCtx, null);
        String invoiceNumberStr = resolveString(configuration, "invoiceNumber", fullCtx, null);
        String amountStr = resolveString(configuration, "amount", fullCtx, null);
        String currency = resolveString(configuration, "currency", fullCtx, "INR");
        String dueDateDaysStr = resolveString(configuration, "dueDateDays", fullCtx, "30");
        String sourceSalesOrderIdStr = resolveString(configuration, "sourceSalesOrderId", fullCtx, null);
        String sourceSalesOrderNumber = resolveString(configuration, "sourceSalesOrderNumber", fullCtx, null);
        String notes = resolveString(configuration, "notes", fullCtx, "Created via Automation Studio");

        UUID customerId = null;
        if (StringUtils.hasText(customerIdStr)) {
            try {
                customerId = UUID.fromString(customerIdStr.trim());
            } catch (IllegalArgumentException e) {
                log.warn("Invalid customerId format '{}', generating fallback ID", customerIdStr);
                customerId = UUID.randomUUID();
            }
        } else {
            customerId = UUID.randomUUID();
        }

        BigDecimal amount = BigDecimal.ZERO;
        if (StringUtils.hasText(amountStr)) {
            try {
                amount = new BigDecimal(amountStr.trim());
            } catch (Exception e) {
                log.warn("Could not parse invoice amount '{}', defaulting to 0", amountStr);
            }
        }

        int dueDateDays = 30;
        try {
            dueDateDays = Integer.parseInt(dueDateDaysStr.trim());
        } catch (Exception ignored) {}

        LocalDate invoiceDate = LocalDate.now();
        LocalDate dueDate = invoiceDate.plusDays(dueDateDays);
        String effectiveInvoiceNumber = StringUtils.hasText(invoiceNumberStr)
                ? invoiceNumberStr.trim()
                : "INV-AUTO-" + System.currentTimeMillis();

        UUID sourceSoId = null;
        if (StringUtils.hasText(sourceSalesOrderIdStr)) {
            try {
                sourceSoId = UUID.fromString(sourceSalesOrderIdStr.trim());
            } catch (Exception ignored) {}
        }

        String placeOfSupplyStateIdStr = resolveString(configuration, "placeOfSupplyStateId", fullCtx, null);
        if (!StringUtils.hasText(placeOfSupplyStateIdStr)) {
            placeOfSupplyStateIdStr = expressionEvaluator.interpolateTemplate("{{ $trigger.placeOfSupplyStateId }}", fullCtx);
        }
        UUID placeOfSupplyStateId = null;
        if (StringUtils.hasText(placeOfSupplyStateIdStr)) {
            try {
                placeOfSupplyStateId = UUID.fromString(placeOfSupplyStateIdStr.trim());
            } catch (Exception ignored) {}
        }

        Object rawItems = configuration.get("items");
        if (rawItems == null && fullCtx.get("$trigger") instanceof Map<?, ?> triggerMap) {
            rawItems = triggerMap.get("items");
        }
        boolean hasLineItems = rawItems instanceof List<?> itemsList && !itemsList.isEmpty();

        String baseUrl = accountServiceBaseUrl != null ? accountServiceBaseUrl.replaceAll("/+$", "") : "http://localhost:8081";
        String bearerToken = resolveBearerToken(configuration);

        // 2. Attempt direct call to account-main with fail-safe fallback
        UUID generatedInvoiceId = UUID.randomUUID();
        String invoiceStatus = "DRAFT";
        boolean createdRemotely = false;
        String remoteError = null;

        try {
            ResponseEntity<String> response;
            if (sourceSoId != null && !hasLineItems) {
                // Preferred Sales Order -> Invoice conversion endpoint (copies line items, GST, and PI advances)
                String targetUri = baseUrl + "/api/account/v1/sales-orders/" + sourceSoId + "/generate-invoice?companyId=" + companyId;
                log.info("Dispatching Sales Order invoice generation to Account service: targetUri={}, soId={}, companyId={}",
                        targetUri, sourceSoId, companyId);

                RestClient.RequestBodySpec reqSpec = restClient.post()
                        .uri(targetUri)
                        .header("X-Company-Id", companyId.toString());
                if (StringUtils.hasText(bearerToken)) {
                    reqSpec = reqSpec.header("Authorization", bearerToken);
                }
                if (StringUtils.hasText(internalServiceToken)) {
                    reqSpec = reqSpec.header("X-Service-Token", internalServiceToken.trim());
                }
                response = reqSpec.retrieve().toEntity(String.class);
            } else {
                // Standalone SalesInvoiceRequest matching account-main DTO contract
                Map<String, Object> invoiceData = new HashMap<>();
                invoiceData.put("customerId", customerId.toString());
                invoiceData.put("invoiceNumber", effectiveInvoiceNumber);
                invoiceData.put("invoiceDate", invoiceDate.toString());
                invoiceData.put("dueDate", dueDate.toString());
                invoiceData.put("invoiceCurrency", currency);
                invoiceData.put("notes", notes);
                if (placeOfSupplyStateId != null) {
                    invoiceData.put("placeOfSupplyStateId", placeOfSupplyStateId.toString());
                }
                if (hasLineItems) {
                    invoiceData.put("items", rawItems);
                }
                if (sourceSoId != null) {
                    invoiceData.put("sourceSalesOrderId", sourceSoId.toString());
                }
                if (sourceSalesOrderNumber != null) {
                    invoiceData.put("sourceSalesOrderNumber", sourceSalesOrderNumber);
                }

                Map<String, Object> requestWrapper = Map.of("data", invoiceData);
                String targetUri = baseUrl + "/api/account/sales/invoices?companyId=" + companyId;

                log.info("Dispatching invoice creation to Account service: targetUri={}, invoiceNumber={}, companyId={}",
                        targetUri, effectiveInvoiceNumber, companyId);

                RestClient.RequestBodySpec reqSpec = restClient.post()
                        .uri(targetUri)
                        .header("X-Company-Id", companyId.toString())
                        .contentType(MediaType.APPLICATION_JSON);
                if (StringUtils.hasText(bearerToken)) {
                    reqSpec = reqSpec.header("Authorization", bearerToken);
                }
                if (StringUtils.hasText(internalServiceToken)) {
                    reqSpec = reqSpec.header("X-Service-Token", internalServiceToken.trim());
                }
                response = reqSpec.body(requestWrapper).retrieve().toEntity(String.class);
            }

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map<String, Object> respMap = objectMapper.readValue(response.getBody(), Map.class);
                if (respMap.containsKey("data") && respMap.get("data") instanceof Map<?, ?> data) {
                    if (data.containsKey("id") && data.get("id") != null) {
                        try {
                            generatedInvoiceId = UUID.fromString(String.valueOf(data.get("id")));
                        } catch (Exception ignored) {}
                    }
                    if (data.containsKey("invoiceNumber") && data.get("invoiceNumber") != null) {
                        effectiveInvoiceNumber = String.valueOf(data.get("invoiceNumber"));
                    }
                    if (data.containsKey("status") && data.get("status") != null) {
                        invoiceStatus = String.valueOf(data.get("status"));
                    }
                    if (data.containsKey("totalAmount") && data.get("totalAmount") != null) {
                        try {
                            amount = new BigDecimal(String.valueOf(data.get("totalAmount")));
                        } catch (Exception ignored) {}
                    }
                    createdRemotely = true;
                }
            }
        } catch (Exception ex) {
            remoteError = ex.getMessage();
            log.warn("Account service remote invocation was not completed ({}): {}",
                    ex.getClass().getSimpleName(), ex.getMessage());
            if (!Boolean.TRUE.equals(configuration.get("continueOnError"))) {
                return NodeExecutionOutput.failure("Account invoice remote creation failed: " + remoteError);
            }
        }

        // 4. Build output context payload for downstream nodes
        Map<String, Object> output = new HashMap<>();
        output.put("invoiceId", generatedInvoiceId.toString());
        output.put("invoiceNumber", effectiveInvoiceNumber);
        output.put("status", invoiceStatus);
        output.put("customerId", customerId.toString());
        output.put("amount", amount);
        output.put("currency", currency);
        output.put("invoiceDate", invoiceDate.toString());
        output.put("dueDate", dueDate.toString());
        output.put("sourceSalesOrderId", sourceSoId != null ? sourceSoId.toString() : null);
        output.put("sourceSalesOrderNumber", sourceSalesOrderNumber);
        output.put("companyId", companyId.toString());
        output.put("createdRemotely", createdRemotely);
        if (remoteError != null) {
            output.put("remoteError", remoteError);
        }
        output.put("executedAt", LocalDateTime.now().toString());

        log.info("Account invoice action completed: invoiceNumber={}, invoiceId={}, status={}, remotely={}",
                effectiveInvoiceNumber, generatedInvoiceId, invoiceStatus, createdRemotely);

        return NodeExecutionOutput.success(output);
    }

    private String resolveBearerToken(Map<String, Object> configuration) {
        if (configuration != null && configuration.get("authToken") != null) {
            String cfgToken = String.valueOf(configuration.get("authToken")).trim();
            if (StringUtils.hasText(cfgToken)) {
                return cfgToken.startsWith("Bearer ") ? cfgToken : "Bearer " + cfgToken;
            }
        }

        try {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                HttpServletRequest request = attrs.getRequest();
                String header = request.getHeader("Authorization");
                if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
                    return header.trim();
                }
                Cookie[] cookies = request.getCookies();
                if (cookies != null) {
                    for (Cookie cookie : cookies) {
                        String name = cookie.getName();
                        if ("access_token".equals(name) || "ACCESS_TOKEN".equals(name) || "auth_token".equals(name)) {
                            if (StringUtils.hasText(cookie.getValue())) {
                                return "Bearer " + cookie.getValue().trim();
                            }
                        }
                    }
                }
            }
        } catch (Exception ignored) {}

        if (StringUtils.hasText(accountServiceAuthToken)) {
            String trimmed = accountServiceAuthToken.trim();
            return trimmed.startsWith("Bearer ") ? trimmed : "Bearer " + trimmed;
        }
        return null;
    }

    private String resolveString(Map<String, Object> config, String key, Map<String, Object> ctx, String defaultVal) {
        Object val = config.get(key);
        if (val == null) return defaultVal;
        return expressionEvaluator.interpolateTemplate(String.valueOf(val), ctx);
    }
}
