package com.erp.crm.modules.activity.dto.response;

import com.erp.crm.common.dto.AuditResponseDto;
import com.erp.crm.common.dto.HasAudit;
import com.erp.crm.modules.activity.enums.TaskPriority;
import com.erp.crm.modules.activity.enums.TaskStatus;
import com.erp.crm.modules.activity.enums.TaskType;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskResponse implements HasAudit {

    private UUID id;
    private UUID companyId;
    private String entityType;
    private UUID entityId;
    private String relatedEntityName;
    private String relatedEntityCode;
    private TaskType taskType;
    private String title;
    private String description;
    private TaskPriority priority;
    private TaskStatus status;
    private LocalDate dueDate;
    private LocalTime dueTime;
    private LocalDateTime completedAt;
    private UUID assignedToUserId;
    private String assignedToUsername;
    private UUID createdByUserId;
    private LocalDateTime reminderAt;
    private Boolean reminderSent;
    private UUID createdBy;
    private UUID updatedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private AuditResponseDto audit;
}

