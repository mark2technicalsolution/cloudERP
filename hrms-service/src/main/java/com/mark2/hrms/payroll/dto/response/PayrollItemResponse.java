package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.PaymentStatus;
import lombok.*;
import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PayrollItemResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID payrollRunId;
    private UUID employeeId;
    private UUID salaryRevisionId;
    private UUID fnfSettlementId;
    private Integer calculationVersion;
    private BigDecimal workingDays;
    private BigDecimal presentDays;
    private BigDecimal absentDays;
    private BigDecimal paidLeaveDays;
    private BigDecimal lwpDays;
    private BigDecimal overtimeHours;
    private BigDecimal arrearsPay;
    private BigDecimal grossEarnings;
    private BigDecimal pfDeduction;
    private BigDecimal employerPfContribution;
    private BigDecimal esiDeduction;
    private BigDecimal employerEsiContribution;
    private BigDecimal ptDeduction;
    private BigDecimal tdsDeduction;
    private BigDecimal lwfEmployeeDeduction;
    private BigDecimal lwfEmployerContribution;
    private BigDecimal gratuityAccrual;
    private BigDecimal lwpDeduction;
    private BigDecimal advanceDeduction;
    private BigDecimal loanDeduction;
    private BigDecimal otherDeductions;
    private BigDecimal totalDeductions;
    private BigDecimal netPay;
    private JsonNode calculationInputsJson;
    private JsonNode salarySnapshotJson;
    private JsonNode statutorySnapshotJson;
    private String salarySnapshotHash;
    private String statutorySnapshotHash;
    private OffsetDateTime calculatedAt;
    private OffsetDateTime finalizedAt;
    private Boolean isOnHold;
    private String holdReason;
    private PaymentStatus paymentStatus;
    private String bankReference;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
