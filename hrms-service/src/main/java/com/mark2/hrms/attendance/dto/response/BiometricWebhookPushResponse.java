package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;
import java.time.OffsetDateTime;

import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
@Builder
public class BiometricWebhookPushResponse implements HasAudit {
    private UUID deviceId;
    private String deviceCode;
    private int receivedCount;
    private int processedCount;
    private int duplicateCount;
    private int failedCount;
    private List<String> errors;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
