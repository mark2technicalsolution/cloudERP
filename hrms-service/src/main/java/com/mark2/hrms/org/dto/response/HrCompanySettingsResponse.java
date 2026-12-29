package com.mark2.hrms.org.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HrCompanySettingsResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private String employeeIdPrefix;
    private Integer employeeIdSeq;
    private UUID defaultShiftId;
    private Integer workingDaysPerMonth;
    private Integer payrollCutoffDay;
    private BigDecimal faceRecognitionThreshold;
    private Boolean livenessRequired;
    private Integer duplicatePunchWindowMinutes;
    private Boolean geofencingEnabled;
    private Integer defaultGeofenceRadiusMeters;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
