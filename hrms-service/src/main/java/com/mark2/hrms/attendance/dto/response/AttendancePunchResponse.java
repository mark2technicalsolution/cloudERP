package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.PunchSource;
import com.mark2.hrms.common.enums.PunchType;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AttendancePunchResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private String employeeCode;
    private String employeeName;
    private UUID attendanceRecordId;
    private UUID branchId;
    private String branchName;
    private OffsetDateTime punchTime;
    private PunchType punchType;
    private Integer punchSequence;
    private PunchSource source;
    private String idempotencyKey;
    private Boolean isDuplicateIgnored;
    private Double latitude;
    private Double longitude;
    private Double accuracyMeters;
    private Double distanceMeters;
    private String geofenceStatus;
    private OffsetDateTime createdAt;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
