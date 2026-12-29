package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PayrollArrearResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private UUID employeeSalaryId;
    private UUID payrollItemId;
    private Integer arrearMonth;
    private Integer arrearYear;
    private BigDecimal amount;
    private String status;
    private OffsetDateTime createdAt;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
