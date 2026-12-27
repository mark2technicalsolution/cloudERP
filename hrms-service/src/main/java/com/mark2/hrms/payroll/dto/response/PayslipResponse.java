package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PayslipResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID payrollItemId;
    private UUID employeeId;
    private String payslipNumber;
    private Integer payrollMonth;
    private Integer payrollYear;
    private String pdfStorageKey;
    private UUID communicationNotificationId;
    private OffsetDateTime generatedAt;
    private OffsetDateTime emailedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
