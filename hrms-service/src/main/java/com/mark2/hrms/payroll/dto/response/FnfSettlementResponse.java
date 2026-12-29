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
public class FnfSettlementResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private UUID payrollRunId;
    private LocalDate exitDate;
    private BigDecimal leaveEncashmentDays;
    private BigDecimal leaveEncashmentAmount;
    private BigDecimal gratuityAmount;
    private BigDecimal noticeRecoveryAmount;
    private BigDecimal loanRecoveryAmount;
    private BigDecimal netSettlementAmount;
    private ApprovalStatus status;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
