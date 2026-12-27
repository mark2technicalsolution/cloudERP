package com.mark2.hrms.workforce.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.IntegrationSyncStatus;
import lombok.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WorkforceAllocationResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private UUID branchId;
    private UUID shiftId;
    private UUID workCenterId;
    private UUID manufacturingOperationId;
    private UUID manufacturingOrderId;
    private LocalDate effectiveFrom;
    private LocalDate effectiveTo;
    private IntegrationSyncStatus syncStatus;
    private OffsetDateTime lastSyncedAt;
    private String lastErrorMessage;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
