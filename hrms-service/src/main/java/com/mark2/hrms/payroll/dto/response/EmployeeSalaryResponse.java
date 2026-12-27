package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeSalaryResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private UUID salaryStructureId;
    private LocalDate effectiveFrom;
    private LocalDate effectiveTo;
    private BigDecimal ctcMonthly;
    private Boolean pfApplicable;
    private Boolean esiApplicable;
    private Boolean ptApplicable;
    private Boolean lwfApplicable;
    private String tdsRegime;
    private BigDecimal tdsMonthlyOverride;
    private Boolean isCurrent;
    private String revisionReason;
    private UUID createdBy;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID updatedBy;
    private AuditResponseDto audit;
}
