package com.erp.crm.modules.activity.dto.response;

import com.erp.crm.common.dto.AuditResponseDto;
import com.erp.crm.common.dto.HasAudit;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityResponse implements HasAudit {

    private UUID id;
    private UUID companyId;
    private String entityType;
    private UUID entityId;
    private String relatedEntityType;
    private UUID relatedEntityId;
    private String relatedEntityName;
    private String relatedEntityCode;
    private Boolean isAutomated;
    private String activityType;
    private String subject;
    private String description;
    private LocalDateTime activityAt;
    private UUID performedByUserId;
    private String performedByName;
    private String createdByName;
    private Integer durationMinutes;
    private Integer durationSeconds;
    private String outcome;
    private String callOutcome;
    private UUID createdBy;
    private UUID updatedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private AuditResponseDto audit;
}

