package com.mark2.hrms.ess.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HrAnnouncementResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID branchId;
    private UUID departmentId;
    private String title;
    private String content;
    private String priority;
    private OffsetDateTime publishedAt;
    private OffsetDateTime expiresAt;
    private Boolean isActive;
    private UUID createdBy;
    private OffsetDateTime createdAt;

    private UUID updatedBy;
    private OffsetDateTime updatedAt;
    private AuditResponseDto audit;
}
