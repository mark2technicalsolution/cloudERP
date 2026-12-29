package com.mark2.hrms.employee.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeEmploymentHistoryResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private String eventType;
    private LocalDate effectiveDate;
    private UUID fromBranchId;
    private UUID toBranchId;
    private UUID fromDepartmentId;
    private UUID toDepartmentId;
    private UUID fromDesignationId;
    private UUID toDesignationId;
    private String remarks;
    private OffsetDateTime createdAt;
    private UUID createdBy;

    private UUID updatedBy;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
