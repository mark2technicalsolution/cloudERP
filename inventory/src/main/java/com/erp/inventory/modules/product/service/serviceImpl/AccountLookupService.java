package com.erp.inventory.modules.product.service.serviceImpl;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class AccountLookupService {

    public record AccountSummary(String code, String name) {}

    private final RestClient restClient;
    private final String coreServiceUrl;
    private final Map<String, AccountSummary> cache = new ConcurrentHashMap<>();

    public AccountLookupService(
            RestClient restClient,
            @Value("${core.service.url:http://account-service:8081}") String coreServiceUrl) {
        this.restClient = restClient;
        this.coreServiceUrl = coreServiceUrl;
    }

    public AccountSummary resolveAccount(UUID accountId, UUID companyId) {
        if (accountId == null) {
            return null;
        }
        String cacheKey = (companyId != null ? companyId.toString() : "global") + ":" + accountId;
        AccountSummary cached = cache.get(cacheKey);
        if (cached != null) {
            return cached;
        }

        try {
            String url = coreServiceUrl + "/api/account/chart-of-accounts/" + accountId;
            RestClient.RequestHeadersSpec<?> spec = restClient.get().uri(url);

            ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest req = attrs.getRequest();
                String auth = req.getHeader("Authorization");
                if (auth != null && !auth.isBlank()) {
                    spec = spec.header("Authorization", auth);
                }
                String cookie = req.getHeader("Cookie");
                if (cookie != null && !cookie.isBlank()) {
                    spec = spec.header("Cookie", cookie);
                }
            }
            if (companyId != null) {
                spec = spec.header("X-Company-Id", companyId.toString());
            }

            Map<String, Object> body = spec.retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (body != null && body.get("data") instanceof Map<?, ?> data) {
                String code = asString(data.get("accountCode"));
                if (code == null) {
                    code = asString(data.get("code"));
                }
                String name = asString(data.get("accountName"));
                if (name == null) {
                    name = asString(data.get("name"));
                }
                if (code != null || name != null) {
                    AccountSummary summary = new AccountSummary(code, name);
                    if (cache.size() > 2000) {
                        cache.clear();
                    }
                    cache.put(cacheKey, summary);
                    return summary;
                }
            }
        } catch (Exception e) {
            log.debug("Could not resolve account {} from {}: {}", accountId, coreServiceUrl, e.getMessage());
        }
        return null;
    }

    private String asString(Object val) {
        if (val == null) return null;
        String s = String.valueOf(val).trim();
        return s.isEmpty() ? null : s;
    }
}
