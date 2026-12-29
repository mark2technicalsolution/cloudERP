package com.mark2.hrms.leave.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeavePolicyResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private String code;
    private String name;
    private String accrualFrequency;
    private Boolean allowNegativeBalance;
    private Boolean sandwichRuleEnabled;
    private Boolean isDefault;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
