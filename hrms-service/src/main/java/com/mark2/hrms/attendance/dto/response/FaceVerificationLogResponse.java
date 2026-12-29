package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.FaceVerificationStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class FaceVerificationLogResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID cameraId;
    private UUID branchId;
    private UUID employeeId;
    private UUID punchId;
    private OffsetDateTime attemptedAt;
    private Boolean livenessPassed;
    private BigDecimal confidenceScore;
    private FaceVerificationStatus verificationStatus;
    private String failureReason;
    private OffsetDateTime createdAt;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
