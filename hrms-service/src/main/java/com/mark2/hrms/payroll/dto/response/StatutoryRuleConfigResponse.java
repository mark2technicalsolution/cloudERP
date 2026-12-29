package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.StatutoryRuleType;
import lombok.*;
import tools.jackson.databind.JsonNode;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StatutoryRuleConfigResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private StatutoryRuleType ruleType;
    private String stateCode;
    private LocalDate effectiveFrom;
    private LocalDate effectiveTo;
    private JsonNode ruleConfigJson;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
