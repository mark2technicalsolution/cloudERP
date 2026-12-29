package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.BiometricConnectionMode;
import com.mark2.hrms.common.enums.DeviceStatus;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BiometricDeviceResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID branchId;
    private String deviceCode;
    private String deviceName;
    private String manufacturer;
    private String model;
    private String serialNumber;
    private BiometricConnectionMode connectionMode;
    private String ipAddress;
    private Integer port;
    private String apiEndpoint;
    private Boolean hasApiKeyConfigured;
    private DeviceStatus status;
    private OffsetDateTime lastSyncAt;
    private String lastErrorMessage;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
