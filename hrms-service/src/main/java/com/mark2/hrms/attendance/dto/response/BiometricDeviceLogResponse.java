package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.PunchType;
import lombok.*;
import tools.jackson.databind.JsonNode;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BiometricDeviceLogResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID deviceId;
    private UUID syncHistoryId;
    private UUID employeeId;
    private UUID punchId;
    private String biometricUserId;
    private OffsetDateTime punchTime;
    private PunchType punchType;
    private String offlineBatchId;
    private String idempotencyKey;
    private String processingStatus;
    private JsonNode rawPayload;
    private String errorMessage;
    private OffsetDateTime createdAt;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
