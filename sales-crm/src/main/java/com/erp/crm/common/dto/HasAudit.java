package com.erp.crm.common.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public interface HasAudit {
    void setCreatedBy(UUID createdBy);
    void setUpdatedBy(UUID updatedBy);
    void setCreatedAt(LocalDateTime createdAt);
    void setUpdatedAt(LocalDateTime updatedAt);
    void setAudit(AuditResponseDto audit);
}
