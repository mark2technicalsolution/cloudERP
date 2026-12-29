package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.DeviceStatus;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class FaceRecognitionCameraResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID branchId;
    private String cameraCode;
    private String cameraName;
    private String locationLabel;
    private String cameraType;
    private Boolean hasDeviceSecretConfigured;
    private DeviceStatus status;
    private OffsetDateTime lastHeartbeatAt;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
