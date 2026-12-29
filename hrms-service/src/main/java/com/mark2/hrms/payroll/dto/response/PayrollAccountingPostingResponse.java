package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.IntegrationSyncStatus;
import com.mark2.hrms.common.enums.PostingType;
import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PayrollAccountingPostingResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID payrollRunId;
    private PostingType postingType;
    private UUID reversalOfPostingId;
    private String idempotencyKey;
    private String correlationId;
    private String requestPayloadHash;
    private String currencyCode;
    private UUID externalJournalEntryId;
    private UUID externalReversalJournalEntryId;
    private String responseReference;
    private BigDecimal totalDebit;
    private BigDecimal totalCredit;
    private IntegrationSyncStatus status;
    private Integer attemptCount;
    private OffsetDateTime lastAttemptAt;
    private String lastErrorMessage;
    private OffsetDateTime postedAt;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
