package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutoCheckInResponse implements HasAudit {
    private boolean checkedIn;
    private boolean alreadyCheckedIn;
    private boolean checkedOut;
    private boolean alreadyCheckedOut;
    private UUID punchId;
    private UUID attendanceRecordId;
    private UUID employeeId;
    private LocalDate attendanceDate;
    private OffsetDateTime checkInTime;
    private OffsetDateTime checkOutTime;
    private String status;
    private String reason;
    private Double distanceMeters;
    private Integer allowedRadiusMeters;
    private String geofenceStatus;
    private UUID branchId;

    private UUID createdBy;
    private UUID updatedBy;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
