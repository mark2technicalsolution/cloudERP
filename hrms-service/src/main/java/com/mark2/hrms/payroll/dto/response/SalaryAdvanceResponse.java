package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.ApprovalStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SalaryAdvanceResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private UUID workflowTransactionId;
    private String workflowStatus;
    private LocalDate requestDate;
    private BigDecimal amount;
    private BigDecimal recoveredAmount;
    private Integer deductionMonth;
    private Integer deductionYear;
    private String reason;
    private ApprovalStatus status;
    private UUID approvedBy;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
