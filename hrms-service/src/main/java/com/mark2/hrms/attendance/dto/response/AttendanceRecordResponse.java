package com.mark2.hrms.attendance.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.AttendanceStatus;
import com.mark2.hrms.common.enums.PunchSource;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AttendanceRecordResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private String employeeCode;
    private String employeeName;
    private LocalDate attendanceDate;
    private UUID branchId;
    private String branchName;
    private UUID shiftId;
    private OffsetDateTime shiftStartAt;
    private OffsetDateTime shiftEndAt;
    private AttendanceStatus status;
    private OffsetDateTime checkInTime;
    private OffsetDateTime checkOutTime;
    private Integer totalPunchCount;
    private Boolean isMissingPunch;
    private BigDecimal workingHours;
    private BigDecimal overtimeHours;
    private Integer lateMinutes;
    private Integer earlyDepartureMinutes;
    private PunchSource checkInSource;
    private PunchSource checkOutSource;
    private Boolean isLocked;
    private String remarks;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
