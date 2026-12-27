package com.mark2.hrms.employee.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeDocumentResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID employeeId;
    private String documentType;
    private String title;
    private String fileName;
    private String contentType;
    private Long fileSize;
    private LocalDate expiryDate;
    private Boolean isVerified;
    private UUID verifiedBy;
    private OffsetDateTime verifiedAt;
    private String notes;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
