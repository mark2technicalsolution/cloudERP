package com.mark2.hrms.payroll.dto.response;

import com.mark2.hrms.common.enums.AttendanceStatus;
import lombok.*;

import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UnresolvedAttendanceIssue {
    private UUID employeeId;
    private String employeeCode;
    private String employeeName;
    private LocalDate attendanceDate;
    private String missingType;
    private AttendanceStatus currentStatus;
    private Boolean resolutionRequired;
}
