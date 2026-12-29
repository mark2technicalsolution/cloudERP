package com.mark2.hrms.common.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public interface HasAudit {
    void setCreatedBy(UUID createdBy);
    void setUpdatedBy(UUID updatedBy);
    void setCreatedAt(OffsetDateTime createdAt);
    void setUpdatedAt(OffsetDateTime updatedAt);
    void setAudit(AuditResponseDto audit);
}
