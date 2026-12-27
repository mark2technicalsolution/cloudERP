package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LoanRepaymentResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID loanId;
    private UUID payrollItemId;
    private LocalDate repaymentDate;
    private BigDecimal amount;
    private BigDecimal balanceAfter;
    private OffsetDateTime createdAt;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
