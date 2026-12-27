package com.mark2.hrms.ess.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.ApprovalStatus;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HrRequestResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private UUID workflowTransactionId;
    private String workflowStatus;
    private String requestType;
    private String subject;
    private String description;
    private ApprovalStatus status;
    private UUID resolvedBy;
    private OffsetDateTime resolvedAt;
    private String resolutionNotes;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
