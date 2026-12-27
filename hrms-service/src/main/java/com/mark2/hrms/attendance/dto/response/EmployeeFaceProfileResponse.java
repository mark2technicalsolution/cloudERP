package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeFaceProfileResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private String embeddingVersion;
    private String templateHash;
    private BigDecimal qualityScore;
    private Boolean livenessVerified;
    private Boolean consentGiven;
    private OffsetDateTime consentTimestamp;
    private OffsetDateTime consentWithdrawnAt;
    private UUID revokedBy;
    private String revocationReason;
    private UUID enrolledBy;
    private OffsetDateTime enrolledAt;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
