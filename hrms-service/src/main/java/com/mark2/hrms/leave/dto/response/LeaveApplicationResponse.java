package com.mark2.hrms.leave.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.ApprovalStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeaveApplicationResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private UUID leaveTypeId;
    private UUID workflowTransactionId;
    private String workflowStatus;
    private OffsetDateTime workflowLastSyncedAt;
    private LocalDate fromDate;
    private LocalDate toDate;
    private BigDecimal totalDays;
    private Boolean isHalfDay;
    private String halfDaySession;
    private String reason;
    private ApprovalStatus status;
    private UUID approvedBy;
    private OffsetDateTime approvedAt;
    private String rejectionReason;
    private UUID createdBy;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID updatedBy;
    private AuditResponseDto audit;
}
