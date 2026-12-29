package com.erp.crm.common.entity;

import com.erp.crm.common.security.CurrentUserContext;
import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Getter
@Setter
@MappedSuperclass
public abstract class BaseEntity {

    @Column(name = "company_id", nullable = false)
    private UUID companyId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_by_username")
    private String createdByUsername;

    @Column(name = "updated_by")
    private UUID updatedBy;

    @Column(name = "updated_by_username")
    private String updatedByUsername;

    @Column(name = "is_deleted", nullable = false)
    private Boolean isDeleted = false;

    @PrePersist
    public void prePersist() {
        if (this.isDeleted == null) {
            this.isDeleted = false;
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        UUID currentUserId = CurrentUserContext.getUserId();
        String currentUsername = resolveCurrentUsername();
        if (this.createdBy == null && currentUserId != null) {
            this.createdBy = currentUserId;
        }
        if (this.createdByUsername == null || this.createdByUsername.isBlank()) {
            this.createdByUsername = currentUsername;
        }
        if (currentUserId != null) {
            this.updatedBy = currentUserId;
        }
        this.updatedByUsername = currentUsername;
    }

    @PreUpdate
    public void preUpdate() {
        if (this.isDeleted == null) {
            this.isDeleted = false;
        }
        this.updatedAt = LocalDateTime.now();
        UUID currentUserId = CurrentUserContext.getUserId();
        if (currentUserId != null) {
            this.updatedBy = currentUserId;
        }
        this.updatedByUsername = resolveCurrentUsername();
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
