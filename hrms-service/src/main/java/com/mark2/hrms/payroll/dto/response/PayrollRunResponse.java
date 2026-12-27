package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.IntegrationSyncStatus;
import com.mark2.hrms.common.enums.PayrollRunStatus;
import com.mark2.hrms.common.enums.PayrollRunType;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PayrollRunResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private Integer payrollMonth;
    private Integer payrollYear;
    private PayrollRunType runType;
    private Integer runNumber;
    private Integer calculationVersion;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private Integer totalEmployees;
    private BigDecimal totalGross;
    private BigDecimal totalEmployerContributions;
    private BigDecimal totalDeductions;
    private BigDecimal totalNet;
    private PayrollRunStatus status;
    private UUID workflowTransactionId;
    private String workflowStatus;
    private OffsetDateTime workflowLastSyncedAt;
    private IntegrationSyncStatus accountingStatus;
    private String correlationId;
    private UUID processedBy;
    private OffsetDateTime processedAt;
    private UUID approvedBy;
    private OffsetDateTime approvedAt;
    private String notes;
    private Boolean provisional;
    private Integer unresolvedAttendanceCount;
    private List<UnresolvedAttendanceIssue> unresolvedAttendance;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
