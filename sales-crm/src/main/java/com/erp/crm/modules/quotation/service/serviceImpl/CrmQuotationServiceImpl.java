package com.erp.crm.modules.quotation.service.serviceImpl;

import com.erp.crm.common.exception.BusinessValidationException;
import com.erp.crm.common.exception.ResourceNotFoundException;
import com.erp.crm.common.util.TenantUtils;
import com.erp.crm.modules.account.repository.CrmAccountRepository;
import com.erp.crm.modules.account.repository.CrmContactRepository;
import com.erp.crm.modules.outbox.service.CrmOutboxService;
import com.erp.crm.modules.quotation.dto.request.QuotationCreateRequest;
import com.erp.crm.modules.quotation.dto.response.ConvertToSalesOrderResponse;
import com.erp.crm.modules.quotation.dto.response.QuotationResponse;
import com.erp.crm.modules.quotation.entity.CrmQuotation;
import com.erp.crm.modules.quotation.entity.CrmQuotationItem;
import com.erp.crm.modules.quotation.entity.CrmQuotationRevision;
import com.erp.crm.modules.quotation.enums.DiscountType;
import com.erp.crm.modules.quotation.enums.QuotationApprovalStatus;
import com.erp.crm.modules.quotation.enums.QuotationStatus;
import com.erp.crm.modules.quotation.repository.CrmQuotationItemRepository;
import com.erp.crm.modules.quotation.repository.CrmQuotationRepository;
import com.erp.crm.modules.quotation.repository.CrmQuotationRevisionRepository;
import com.erp.crm.modules.quotation.service.CrmQuotationService;
import com.erp.crm.modules.setting.entity.CrmCompanySetting;
import com.erp.crm.modules.setting.repository.CrmCompanySettingRepository;
import com.erp.crm.modules.workflow.client.CrmWorkflowClient;
import com.erp.crm.modules.workflow.dto.WorkflowCallbackRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CrmQuotationServiceImpl implements CrmQuotationService {

        private final CrmQuotationRepository quotationRepository;
        private final CrmQuotationItemRepository itemRepository;
        private final CrmQuotationRevisionRepository revisionRepository;
        private final CrmCompanySettingRepository companySettingRepository;
        private final CrmAccountRepository accountRepository;
        private final CrmContactRepository contactRepository;
        private final CrmWorkflowClient workflowClient;
        private final CrmOutboxService outboxService;

        @org.springframework.beans.factory.annotation.Autowired(required = false)
        private com.erp.crm.modules.communication.client.CrmChatEventClient chatEventClient;

        @org.springframework.beans.factory.annotation.Autowired(required = false)
        private com.fasterxml.jackson.databind.ObjectMapper objectMapper;

        @Override
        public QuotationResponse createQuotation(QuotationCreateRequest request, UUID requestCompanyId) {
                UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
                String quoteNumber = generateQuotationNumber();
                log.info("Creating Quotation: {} for companyId: {}", quoteNumber, companyId);

                LocalDate qDate = request.getQuotationDate() != null ? request.getQuotationDate() : LocalDate.now();
                LocalDate vUntil = request.getValidUntil() != null
                                ? request.getValidUntil()
                                : qDate.plusDays(request.getValidityDays() != null ? request.getValidityDays() : 30);
                String posState = (request.getPlaceOfSupplyStateCode() != null
                                && !request.getPlaceOfSupplyStateCode().isBlank())
                                                ? request.getPlaceOfSupplyStateCode()
                                                : (Boolean.TRUE.equals(request.getIsInterState()) ? "99" : "27");

                BigDecimal threshold = companySettingRepository.findByCompanyIdAndIsDeletedFalse(companyId)
                                .map(CrmCompanySetting::getDiscountApprovalThreshold)
                                .orElse(new BigDecimal("15.00"));

                BigDecimal calculatedSubtotal = BigDecimal.ZERO;
                BigDecimal calculatedTaxTotal = BigDecimal.ZERO;
                BigDecimal maxLineDiscountPct = BigDecimal.ZERO;

                List<CrmQuotationItem> itemsToSave = new ArrayList<>();
                int itemOrder = 1;

                if (request.getItems() != null) {
                        for (QuotationCreateRequest.ItemRequest line : request.getItems()) {
                                BigDecimal qty = line.getQuantity() != null ? line.getQuantity() : BigDecimal.ONE;
                                BigDecimal price = line.getUnitPrice() != null ? line.getUnitPrice() : BigDecimal.ZERO;
                                BigDecimal gross = qty.multiply(price);

                                BigDecimal lineDiscountPct = line.getDiscountPct() != null
                                                && line.getDiscountPct().compareTo(BigDecimal.ZERO) > 0
                                                                ? line.getDiscountPct()
                                                                : (line.getDiscountPercent() != null
                                                                                ? line.getDiscountPercent()
                                                                                : BigDecimal.ZERO);
                                if (lineDiscountPct.compareTo(maxLineDiscountPct) > 0) {
                                        maxLineDiscountPct = lineDiscountPct;
                                }

                                BigDecimal lineDiscountAmt = gross.multiply(lineDiscountPct)
                                                .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
                                BigDecimal taxable = gross.subtract(lineDiscountAmt);

                                BigDecimal cgstRate = line.getCgstRate() != null ? line.getCgstRate() : BigDecimal.ZERO;
                                BigDecimal sgstRate = line.getSgstRate() != null ? line.getSgstRate() : BigDecimal.ZERO;
                                BigDecimal igstRate = line.getIgstRate() != null ? line.getIgstRate() : BigDecimal.ZERO;

                                if (cgstRate.compareTo(BigDecimal.ZERO) == 0 && sgstRate.compareTo(BigDecimal.ZERO) == 0
                                                && igstRate.compareTo(BigDecimal.ZERO) == 0) {
                                        BigDecimal taxRate = line.getTaxRatePercent() != null ? line.getTaxRatePercent()
                                                        : BigDecimal.ZERO;
                                        if (Boolean.TRUE.equals(request.getIsInterState())) {
                                                igstRate = taxRate;
                                        } else {
                                                cgstRate = taxRate.divide(BigDecimal.valueOf(2), 2,
                                                                RoundingMode.HALF_UP);
                                                sgstRate = taxRate.divide(BigDecimal.valueOf(2), 2,
                                                                RoundingMode.HALF_UP);
                                        }
                                }

                                BigDecimal cgstAmt = taxable.multiply(cgstRate).divide(BigDecimal.valueOf(100), 4,
                                                RoundingMode.HALF_UP);
                                BigDecimal sgstAmt = taxable.multiply(sgstRate).divide(BigDecimal.valueOf(100), 4,
                                                RoundingMode.HALF_UP);
                                BigDecimal igstAmt = taxable.multiply(igstRate).divide(BigDecimal.valueOf(100), 4,
                                                RoundingMode.HALF_UP);

                                BigDecimal lineTax = cgstAmt.add(sgstAmt).add(igstAmt);
                                BigDecimal lineTotal = taxable.add(lineTax);

                                calculatedSubtotal = calculatedSubtotal.add(taxable);
                                calculatedTaxTotal = calculatedTaxTotal.add(lineTax);

                                String pName = (line.getProductName() != null && !line.getProductName().isBlank())
                                                ? line.getProductName()
                                                : (line.getDescription() != null && !line.getDescription().isBlank()
                                                                ? line.getDescription()
                                                                : "Commercial Item");
                                String hsn = (line.getHsnSacCode() != null && !line.getHsnSacCode().isBlank())
                                                ? line.getHsnSacCode()
                                                : "998313";

                                CrmQuotationItem item = CrmQuotationItem.builder()
                                                .itemOrder(line.getLineNumber() != null ? line.getLineNumber()
                                                                : itemOrder++)
                                                .productId(line.getProductId())
                                                .productCode(line.getProductCode())
                                                .productName(pName)
                                                .hsnSacCode(hsn)
                                                .description(line.getDescription())
                                                .quantity(qty)
                                                .uom(line.getUom() != null ? line.getUom() : "PCS")
                                                .unitPrice(price)
                                                .discountPct(lineDiscountPct)
                                                .discountAmount(lineDiscountAmt)
                                                .taxableAmount(taxable)
                                                .cgstRate(cgstRate)
                                                .cgstAmount(cgstAmt)
                                                .sgstRate(sgstRate)
                                                .sgstAmount(sgstAmt)
                                                .igstRate(igstRate)
                                                .igstAmount(igstAmt)
                                                .totalAmount(lineTotal)
                                                .build();
                                item.setCompanyId(companyId);
                                itemsToSave.add(item);
                        }
                }

                BigDecimal headerDiscountPct = request.getDiscountPct() != null ? request.getDiscountPct()
                                : BigDecimal.ZERO;
                BigDecimal finalTotal = calculatedSubtotal.add(calculatedTaxTotal);
                if (request.getFreightCharges() != null)
                        finalTotal = finalTotal.add(request.getFreightCharges());
                if (request.getOtherCharges() != null)
                        finalTotal = finalTotal.add(request.getOtherCharges());

                boolean approvalRequired = headerDiscountPct.compareTo(threshold) > 0
                                || maxLineDiscountPct.compareTo(threshold) > 0;

                CrmQuotation quotation = CrmQuotation.builder()
                                .quotationNumber(quoteNumber)
                                .quotationDate(qDate)
                                .validUntil(vUntil)
                                .opportunityId(request.getOpportunityId())
                                .accountId(request.getAccountId())
                                .contactId(request.getContactId())
                                .revisionNumber(1)
                                .subtotal(calculatedSubtotal)
                                .discountType(request.getDiscountType() != null ? request.getDiscountType()
                                                : DiscountType.PERCENTAGE)
                                .discountPct(headerDiscountPct)
                                .discountAmount(request.getDiscountAmount() != null ? request.getDiscountAmount()
                                                : BigDecimal.ZERO)
                                .taxAmount(calculatedTaxTotal)
                                .freightCharges(request.getFreightCharges() != null ? request.getFreightCharges()
                                                : BigDecimal.ZERO)
                                .otherCharges(request.getOtherCharges() != null ? request.getOtherCharges()
                                                : BigDecimal.ZERO)
                                .totalAmount(finalTotal)
                                .placeOfSupplyStateCode(posState)
                                .paymentTerms(request.getPaymentTerms())
                                .deliveryTerms(request.getDeliveryTerms())
                                .warrantyTerms(request.getWarrantyTerms())
                                .termsAndConditions(request.getTermsAndConditions())
                                .internalNotes(request.getInternalNotes())
                                .customerNotes(request.getCustomerNotes())
                                .ownerUserId(TenantUtils.getCurrentUserId())
                                .status(approvalRequired ? QuotationStatus.PENDING_APPROVAL : QuotationStatus.DRAFT)
                                .approvalStatus(approvalRequired ? QuotationApprovalStatus.PENDING
                                                : QuotationApprovalStatus.NONE)
                                .discountApprovalRequired(approvalRequired)
                                .build();
                quotation.setCompanyId(companyId);

                CrmQuotation savedQuotation = quotationRepository.save(quotation);

                for (CrmQuotationItem item : itemsToSave) {
                        item.setQuotationId(savedQuotation.getId());
                        itemRepository.save(item);
                }

                // Save Revision Snapshot
                revisionRepository.save(CrmQuotationRevision.builder()
                                .companyId(companyId)
                                .quotationId(savedQuotation.getId())
                                .revisionNumber(1)
                                .revisionNotes("Initial quotation generation")
                                .snapshotJson("{\"quoteNumber\":\"" + quoteNumber + "\",\"totalAmount\":" + finalTotal
                                                + "}")
                                .revisedByUserId(TenantUtils.getCurrentUserId())
                                .build());

                // If approval required, initiate workflow transaction
                if (approvalRequired) {
                        Map<String, Object> vars = new HashMap<>();
                        vars.put("totalAmount", finalTotal);
                        vars.put("discountPct", headerDiscountPct);
                        vars.put("quoteNumber", quoteNumber);
                        UUID txnId = workflowClient.initiateQuotationApproval(companyId, savedQuotation.getId(),
                                        quoteNumber, TenantUtils.getCurrentUserId(), "Current User", vars);
                        savedQuotation.setWorkflowTransactionId(txnId);
                        quotationRepository.save(savedQuotation);
                }

                // Notify internal company chat channel via common communication-service API
                if (chatEventClient != null) {
                        try {
                                Map<String, Object> metadata = new HashMap<>();
                                metadata.put("quotationNumber", quoteNumber);
                                metadata.put("totalAmount", finalTotal);
                                metadata.put("accountId", request.getAccountId());
                                metadata.put("opportunityId", request.getOpportunityId());
                                metadata.put("status",
                                                savedQuotation.getStatus() != null ? savedQuotation.getStatus().name()
                                                                : "DRAFT");
                                chatEventClient.sendQuotationRequestedEvent(
                                                companyId,
                                                savedQuotation.getId(),
                                                quoteNumber,
                                                TenantUtils.getCurrentUserId(),
                                                "CRM Sales Operator",
                                                metadata);
                        } catch (Exception ex) {
                                log.warn("Non-blocking failure notifying chat channel of quotation {}: {}", quoteNumber,
                                                ex.getMessage());
                        }
                }

                return enrichResponse(savedQuotation);
        }

        @Override
        @Transactional(readOnly = true)
        public QuotationResponse getQuotationById(UUID id, UUID requestCompanyId) {
                UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
                CrmQuotation quotation = quotationRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, id)
                                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));
                return enrichResponse(quotation);
        }

        @Override
        @Transactional(readOnly = true)
        public Page<QuotationResponse> getAllQuotations(UUID requestCompanyId, Pageable pageable) {
                UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
                return quotationRepository.findByCompanyIdAndIsDeletedFalse(companyId, pageable)
                                .map(this::enrichResponse);
        }

        @Override
        public QuotationResponse submitForApproval(UUID id, UUID requestCompanyId) {
                UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
                CrmQuotation quotation = quotationRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, id)
                                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));

                quotation.setStatus(QuotationStatus.PENDING_APPROVAL);
                quotation.setApprovalStatus(QuotationApprovalStatus.PENDING);

                Map<String, Object> vars = new HashMap<>();
                vars.put("totalAmount", quotation.getTotalAmount());
                vars.put("discountPct", quotation.getDiscountPct());
                vars.put("quoteNumber", quotation.getQuotationNumber());

                UUID txnId = workflowClient.initiateQuotationApproval(companyId, quotation.getId(),
                                quotation.getQuotationNumber(), TenantUtils.getCurrentUserId(), "Current User", vars);
                quotation.setWorkflowTransactionId(txnId);

                CrmQuotation saved = quotationRepository.save(quotation);

                if (chatEventClient != null) {
                        try {
                                Map<String, Object> metadata = new HashMap<>();
                                metadata.put("quotationNumber", quotation.getQuotationNumber());
                                metadata.put("totalAmount", quotation.getTotalAmount());
                                metadata.put("status", "PENDING_APPROVAL");
                                chatEventClient.sendQuotationRequestedEvent(
                                                companyId,
                                                quotation.getId(),
                                                quotation.getQuotationNumber(),
                                                TenantUtils.getCurrentUserId(),
                                                "CRM Sales Operator",
                                                metadata);
                        } catch (Exception ex) {
                                log.warn("Non-blocking failure notifying chat channel of quotation submission {}: {}",
                                                quotation.getQuotationNumber(), ex.getMessage());
                        }
                }

                return enrichResponse(saved);
        }

        @Override
        public QuotationResponse approveQuotation(UUID id, UUID requestCompanyId) {
                assertCanApproveCrmQuotation();
                UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
                CrmQuotation quotation = quotationRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, id)
                                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));

                if (quotation.getStatus() != QuotationStatus.DRAFT
                                && quotation.getStatus() != QuotationStatus.PENDING_APPROVAL) {
                        throw new BusinessValidationException(
                                        "Only DRAFT or PENDING_APPROVAL quotations can be approved.");
                }

                quotation.setStatus(QuotationStatus.APPROVED);
                quotation.setApprovalStatus(QuotationApprovalStatus.APPROVED);
                quotation.setApprovedAt(LocalDateTime.now());
                quotation.setApprovedByUserId(TenantUtils.getCurrentUserId());

                CrmQuotation saved = quotationRepository.save(quotation);
                outboxService.publishEvent(companyId, "QUOTATION", quotation.getId(),
                                "QUOTATION_APPROVED", "{\"quotationId\":\"" + quotation.getId()
                                                + "\",\"quoteNumber\":\"" + quotation.getQuotationNumber() + "\"}");

                return enrichResponse(saved);
        }

        @Override
        public QuotationResponse rejectQuotation(UUID id, UUID requestCompanyId, String reason) {
                UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
                CrmQuotation quotation = quotationRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, id)
                                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));

                quotation.setStatus(QuotationStatus.REJECTED);
                quotation.setApprovalStatus(QuotationApprovalStatus.REJECTED);
                if (reason != null && !reason.isBlank()) {
                        quotation.setInternalNotes(
                                        (quotation.getInternalNotes() != null ? quotation.getInternalNotes() + "\n"
                                                        : "") + "Rejection Reason: " + reason);
                }

                CrmQuotation saved = quotationRepository.save(quotation);
                outboxService.publishEvent(companyId, "QUOTATION", quotation.getId(),
                                "QUOTATION_REJECTED", "{\"quotationId\":\"" + quotation.getId() + "\",\"reason\":\""
                                                + (reason != null ? reason : "") + "\"}");

                return enrichResponse(saved);
        }

        @Override
        public void handleWorkflowCallback(WorkflowCallbackRequest callback) {
                log.info("Received workflow callback for doc: {} [action: {}, status: {}]",
                                callback.getDocumentId(), callback.getAction(), callback.getStatus());

                Optional<CrmQuotation> opt = quotationRepository.findById(callback.getDocumentId());
                if (opt.isEmpty()) {
                        log.warn("Quotation not found for callback docId: {}", callback.getDocumentId());
                        return;
                }

                CrmQuotation quotation = opt.get();
                if ("APPROVE".equalsIgnoreCase(callback.getAction())
                                || "APPROVED".equalsIgnoreCase(callback.getStatus())) {
                        quotation.setStatus(QuotationStatus.APPROVED);
                        quotation.setApprovalStatus(QuotationApprovalStatus.APPROVED);
                        quotation.setApprovedAt(LocalDateTime.now());
                        quotation.setApprovedByUserId(callback.getResolvedByUserId());
                        log.info("Quotation {} marked APPROVED via workflow-service callback",
                                        quotation.getQuotationNumber());
                } else if ("REJECT".equalsIgnoreCase(callback.getAction())
                                || "REJECTED".equalsIgnoreCase(callback.getStatus())) {
                        quotation.setStatus(QuotationStatus.REJECTED);
                        quotation.setApprovalStatus(QuotationApprovalStatus.REJECTED);
                        log.info("Quotation {} marked REJECTED via workflow-service callback",
                                        quotation.getQuotationNumber());
                }

                quotationRepository.save(quotation);
                outboxService.publishEvent(quotation.getCompanyId(), "QUOTATION", quotation.getId(),
                                "QUOTATION_WORKFLOW_RESOLVED", "{\"action\":\"" + callback.getAction() + "\"}");

                // Publish event to Automation Studio
                if (workflowClient != null) {
                        Map<String, Object> eventPayload = new HashMap<>();
                        eventPayload.put("quotationId",
                                        quotation.getId() != null ? quotation.getId().toString() : null);
                        eventPayload.put("quotationNumber", quotation.getQuotationNumber());
                        eventPayload.put("status", quotation.getStatus() != null ? quotation.getStatus().name() : null);
                        eventPayload.put("totalAmount", quotation.getTotalAmount());
                        eventPayload.put("accountId",
                                        quotation.getAccountId() != null ? quotation.getAccountId().toString() : null);
                        eventPayload.put("contactId",
                                        quotation.getContactId() != null ? quotation.getContactId().toString() : null);
                        eventPayload.put("action", callback.getAction());

                        String eventName = "APPROVED".equalsIgnoreCase(
                                        quotation.getStatus() != null ? quotation.getStatus().name() : "")
                                                        ? "quotation.approved"
                                                        : "quotation.rejected";

                        workflowClient.publishDomainEvent(quotation.getCompanyId(), eventName, "QUOTATION",
                                        quotation.getId() != null ? quotation.getId().toString() : null,
                                        quotation.getQuotationNumber(), eventPayload);
                }
        }

    @Override
    public ConvertToSalesOrderResponse convertToSalesOrder(UUID id, UUID requestCompanyId) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
        CrmQuotation quotation = quotationRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));

        if (quotation.getStatus() == QuotationStatus.PENDING_APPROVAL
                || quotation.getApprovalStatus() == QuotationApprovalStatus.PENDING) {
            throw new BusinessValidationException("Cannot convert quotation while Sales Manager approval is pending.");
        }
        if (quotation.getStatus() == QuotationStatus.REJECTED
                || quotation.getStatus() == QuotationStatus.CANCELLED
                || quotation.getStatus() == QuotationStatus.EXPIRED
                || quotation.getStatus() == QuotationStatus.DRAFT
                || quotation.getApprovalStatus() == QuotationApprovalStatus.REJECTED) {
            throw new BusinessValidationException("Quotation must be approved or accepted before converting to a Sales Order (current status: "
                    + quotation.getStatus() + ", approval: " + quotation.getApprovalStatus() + ").");
        }
        if (Boolean.TRUE.equals(quotation.getDiscountApprovalRequired())
                && quotation.getApprovalStatus() != QuotationApprovalStatus.APPROVED) {
            throw new BusinessValidationException("Discount threshold rule requires Sales Manager approval before converting this quotation.");
        }
        if (quotation.getValidUntil() != null && quotation.getValidUntil().isBefore(LocalDate.now())) {
            throw new BusinessValidationException("Cannot convert expired quotation (valid until " + quotation.getValidUntil() + ").");
        }

        UUID soId = UUID.randomUUID();
        String soNumber = "SO-" + LocalDate.now().getYear() + "-" + String.format("%05d", ThreadLocalRandom.current().nextInt(1, 99999));

        quotation.setStatus(QuotationStatus.CONVERTED_TO_ORDER);
        quotation.setAccountMainSalesOrderId(soId);
        quotationRepository.save(quotation);

        // Publish rich event to Outbox for account-main to consume
        String eventPayload = buildQuotationConvertedPayload(companyId, quotation, soId, soNumber);
        outboxService.publishEvent(companyId, "QUOTATION", quotation.getId(),
                "QUOTATION_CONVERTED_TO_ORDER",
                eventPayload);

        return ConvertToSalesOrderResponse.builder()
                .quotationId(quotation.getId())
                .quotationNumber(quotation.getQuotationNumber())
                .salesOrderId(soId)
                .salesOrderNumber(soNumber)
                .status("CONVERTED_TO_ORDER")
                .build();
    }

        private String buildQuotationConvertedPayload(UUID companyId, CrmQuotation quotation, UUID soId, String soNumber) {
                Map<String, Object> payload = new LinkedHashMap<>();
                payload.put("eventType", "QUOTATION_CONVERTED_TO_ORDER");
                payload.put("companyId", companyId != null ? companyId.toString() : null);
                payload.put("quotationId", quotation.getId() != null ? quotation.getId().toString() : null);
                payload.put("quotationNumber", quotation.getQuotationNumber());
                payload.put("quotationDate", quotation.getQuotationDate() != null ? quotation.getQuotationDate().toString() : null);
                payload.put("validUntil", quotation.getValidUntil() != null ? quotation.getValidUntil().toString() : null);
                payload.put("salesOrderId", soId != null ? soId.toString() : null);
                payload.put("soNumber", soNumber);
                payload.put("currency", quotation.getCurrency());
                payload.put("exchangeRate", quotation.getExchangeRate());
                payload.put("placeOfSupplyStateCode", quotation.getPlaceOfSupplyStateCode());
                payload.put("subtotal", quotation.getSubtotal());
                payload.put("discountAmount", quotation.getDiscountAmount());
                payload.put("taxAmount", quotation.getTaxAmount());
                payload.put("freightCharges", quotation.getFreightCharges());
                payload.put("otherCharges", quotation.getOtherCharges());
                payload.put("totalAmount", quotation.getTotalAmount());
                payload.put("termsAndConditions", quotation.getTermsAndConditions());
                payload.put("notes", quotation.getCustomerNotes());

                Map<String, Object> customerMap = new LinkedHashMap<>();
                customerMap.put("accountId", quotation.getAccountId() != null ? quotation.getAccountId().toString() : null);
                if (quotation.getAccountId() != null) {
                        accountRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, quotation.getAccountId())
                                        .ifPresent(acc -> {
                                                customerMap.put("accountName", acc.getAccountName());
                                                customerMap.put("gstin", acc.getGstin());
                                                customerMap.put("pan", acc.getPan());
                                                customerMap.put("email", acc.getEmail());
                                                customerMap.put("phone", acc.getPhone());
                                        });
                }
                if (!customerMap.containsKey("accountName") && quotation.getContactId() != null) {
                        contactRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, quotation.getContactId())
                                        .ifPresent(contact -> {
                                                customerMap.put("accountName", contact.getDisplayName());
                                                customerMap.putIfAbsent("email", contact.getEmail());
                                                customerMap.putIfAbsent("phone", contact.getPhone());
                                        });
                }
                payload.put("customer", customerMap);

                List<Map<String, Object>> itemList = new ArrayList<>();
                List<CrmQuotationItem> items = itemRepository
                                .findByCompanyIdAndQuotationIdAndIsDeletedFalseOrderByItemOrderAsc(companyId, quotation.getId());
                for (CrmQuotationItem item : items) {
                        Map<String, Object> itemMap = new LinkedHashMap<>();
                        itemMap.put("itemOrder", item.getItemOrder());
                        itemMap.put("productId", item.getProductId() != null ? item.getProductId().toString() : null);
                        itemMap.put("productCode", item.getProductCode());
                        itemMap.put("productName", item.getProductName());
                        itemMap.put("hsnSacCode", item.getHsnSacCode());
                        itemMap.put("description", item.getDescription());
                        itemMap.put("quantity", item.getQuantity());
                        itemMap.put("uom", item.getUom());
                        itemMap.put("unitPrice", item.getUnitPrice());
                        itemMap.put("discountPct", item.getDiscountPct());
                        itemMap.put("discountAmount", item.getDiscountAmount());
                        itemMap.put("taxableAmount", item.getTaxableAmount());
                        itemMap.put("cgstRate", item.getCgstRate());
                        itemMap.put("cgstAmount", item.getCgstAmount());
                        itemMap.put("sgstRate", item.getSgstRate());
                        itemMap.put("sgstAmount", item.getSgstAmount());
                        itemMap.put("igstRate", item.getIgstRate());
                        itemMap.put("igstAmount", item.getIgstAmount());
                        itemMap.put("cessRate", item.getCessRate());
                        itemMap.put("cessAmount", item.getCessAmount());
                        itemMap.put("totalAmount", item.getTotalAmount());
                        itemList.add(itemMap);
                }
                payload.put("items", itemList);

                try {
                        com.fasterxml.jackson.databind.ObjectMapper mapper = objectMapper != null
                                        ? objectMapper
                                        : new com.fasterxml.jackson.databind.ObjectMapper();
                        return mapper.writeValueAsString(payload);
                } catch (Exception e) {
                        log.warn("Failed to serialize rich QUOTATION_CONVERTED_TO_ORDER payload, falling back to minimal JSON: {}",
                                        e.getMessage());
                        return "{\"quotationId\":\"" + quotation.getId() + "\",\"companyId\":\"" + companyId
                                        + "\",\"salesOrderId\":\"" + soId + "\",\"soNumber\":\"" + soNumber + "\"}";
                }
        }

        private String generateQuotationNumber() {
                return "QT-" + LocalDate.now().getYear() + "-"
                                + String.format("%05d", ThreadLocalRandom.current().nextInt(1, 99999));
        }

        private QuotationResponse enrichResponse(CrmQuotation quotation) {
                String accName = quotation.getAccountId() != null
                                ? accountRepository
                                                .findByCompanyIdAndIdAndIsDeletedFalse(quotation.getCompanyId(),
                                                                quotation.getAccountId())
                                                .map(a -> a.getAccountName()).orElse("")
                                : "";
                String conName = quotation.getContactId() != null
                                ? contactRepository
                                                .findByCompanyIdAndIdAndIsDeletedFalse(quotation.getCompanyId(),
                                                                quotation.getContactId())
                                                .map(c -> c.getDisplayName()).orElse("")
                                : "";

                List<CrmQuotationItem> items = itemRepository
                                .findByCompanyIdAndQuotationIdAndIsDeletedFalseOrderByItemOrderAsc(
                                                quotation.getCompanyId(), quotation.getId());

                List<QuotationResponse.ItemResponse> itemResponses = items.stream()
                                .map(i -> QuotationResponse.ItemResponse.builder()
                                                .id(i.getId())
                                                .itemOrder(i.getItemOrder())
                                                .productId(i.getProductId())
                                                .productCode(i.getProductCode())
                                                .productName(i.getProductName())
                                                .hsnSacCode(i.getHsnSacCode())
                                                .quantity(i.getQuantity())
                                                .uom(i.getUom())
                                                .unitPrice(i.getUnitPrice())
                                                .discountPct(i.getDiscountPct())
                                                .discountAmount(i.getDiscountAmount())
                                                .taxableAmount(i.getTaxableAmount())
                                                .cgstRate(i.getCgstRate())
                                                .cgstAmount(i.getCgstAmount())
                                                .sgstRate(i.getSgstRate())
                                                .sgstAmount(i.getSgstAmount())
                                                .igstRate(i.getIgstRate())
                                                .igstAmount(i.getIgstAmount())
                                                .totalAmount(i.getTotalAmount())
                                                .build())
                                .toList();

                return com.erp.crm.common.dto.AuditMapper.applyAudit(quotation, QuotationResponse.builder()
                                .id(quotation.getId())
                                .companyId(quotation.getCompanyId())
                                .quotationNumber(quotation.getQuotationNumber())
                                .quotationDate(quotation.getQuotationDate())
                                .validUntil(quotation.getValidUntil())
                                .opportunityId(quotation.getOpportunityId())
                                .accountId(quotation.getAccountId())
                                .accountName(accName)
                                .contactId(quotation.getContactId())
                                .contactName(conName)
                                .revisionNumber(quotation.getRevisionNumber())
                                .currency(quotation.getCurrency())
                                .subtotal(quotation.getSubtotal())
                                .discountType(quotation.getDiscountType())
                                .discountPct(quotation.getDiscountPct())
                                .discountAmount(quotation.getDiscountAmount())
                                .taxAmount(quotation.getTaxAmount())
                                .freightCharges(quotation.getFreightCharges())
                                .otherCharges(quotation.getOtherCharges())
                                .totalAmount(quotation.getTotalAmount())
                                .placeOfSupplyStateCode(quotation.getPlaceOfSupplyStateCode())
                                .status(quotation.getStatus())
                                .approvalStatus(quotation.getApprovalStatus())
                                .discountApprovalRequired(quotation.getDiscountApprovalRequired())
                                .workflowTransactionId(quotation.getWorkflowTransactionId())
                                .accountMainSalesOrderId(quotation.getAccountMainSalesOrderId())
                                .items(itemResponses)
                                .createdAt(quotation.getCreatedAt())
                                .updatedAt(quotation.getUpdatedAt())
                                .build());
        }

        private void assertCanApproveCrmQuotation() {
                org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                                .getContext().getAuthentication();
                if (auth == null || !auth.isAuthenticated()
                                || auth.getPrincipal() == null || "anonymousUser".equals(auth.getPrincipal())) {
                        return;
                }
                if (TenantUtils.isSystemAdmin() || com.erp.crm.common.security.CurrentUserContext.isOwner()) {
                        return;
                }
                Set<String> allowed = Set.of("SYSTEM_ADMIN", "SUPER_ADMIN", "OWNER", "COMPANY_ADMIN", "ADMIN",
                                "SALES_MANAGER", "FINANCE_MANAGER", "CFO");
                boolean hasRole = auth.getAuthorities() != null && auth.getAuthorities().stream()
                                .map(org.springframework.security.core.GrantedAuthority::getAuthority)
                                .filter(Objects::nonNull)
                                .map(a -> a.trim().toUpperCase(Locale.ROOT).replaceFirst("^ROLE_", ""))
                                .anyMatch(allowed::contains);
                if (!hasRole) {
                        throw new org.springframework.security.access.AccessDeniedException(
                                        "Only Sales Manager or an authorized approver can approve quotations.");
                }
        }
}
