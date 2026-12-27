package com.erp.inventory.common.audit;

import com.erp.inventory.common.entity.BaseEntity;
import com.erp.inventory.common.security.CurrentUserContext;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

import java.util.UUID;

public class InventoryAuditListener {

    @PrePersist
    public void onPrePersist(BaseEntity entity) {
        UUID currentUserId = CurrentUserContext.getUserId();
        String currentUsername = resolveCurrentUsername();

        if (entity.getCreatedBy() == null && currentUserId != null) {
            entity.setCreatedBy(currentUserId);
        }
        if (entity.getCreatedByUsername() == null || entity.getCreatedByUsername().isBlank()) {
            entity.setCreatedByUsername(currentUsername);
        }
        if (currentUserId != null) {
            entity.setUpdatedBy(currentUserId);
        }
        entity.setUpdatedByUsername(currentUsername);
    }

    @PreUpdate
    public void onPreUpdate(BaseEntity entity) {
        UUID currentUserId = CurrentUserContext.getUserId();
        String currentUsername = resolveCurrentUsername();

        if (currentUserId != null) {
            entity.setUpdatedBy(currentUserId);
        }
        entity.setUpdatedByUsername(currentUsername);
    }

    private String resolveCurrentUsername() {
        String username = CurrentUserContext.getUsername();
        if (username != null && !username.isBlank()) {
            return username;
        }
        String fullName = CurrentUserContext.getUserFullName();
        if (fullName != null && !fullName.isBlank()) {
            return fullName;
        }
        return "system";
    }
}
