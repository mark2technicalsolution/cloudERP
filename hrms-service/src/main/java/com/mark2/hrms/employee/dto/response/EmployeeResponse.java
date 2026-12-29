package com.mark2.hrms.employee.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import com.mark2.hrms.common.enums.EmployeeStatus;
import com.mark2.hrms.common.enums.EmploymentType;
import lombok.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID organizationId;
    private UUID authUserId;
    private String employeeCode;
    private String firstName;
    private String lastName;
    private String fullName;
    private String workEmail;
    private String phone;
    private EmploymentType employmentType;
    private EmployeeStatus status;
    private LocalDate joiningDate;
    private LocalDate confirmationDate;
    private LocalDate resignationDate;
    private LocalDate terminationDate;
    private LocalDate lastWorkingDate;
    private String exitReason;
    private UUID branchId;
    private String branchName;
    private UUID departmentId;
    private String departmentName;
    private UUID designationId;
    private String designationTitle;
    private UUID reportingManagerId;
    private UUID defaultShiftId;
    private String panMasked;
    private String aadhaarLast4;
    private String uanNumber;
    private String esicNumber;
    private String bankName;
    private String bankAccountMasked;
    private String bankIfsc;
    private Boolean geofenceExempt;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
