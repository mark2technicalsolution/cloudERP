package com.erp.manufacturing.common.entity;

import com.erp.manufacturing.common.dto.AuditMapper;
import com.erp.manufacturing.common.dto.AuditResponseDto;
import com.erp.manufacturing.util.CurrentUserContext;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Transient;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;
import java.util.UUID;

@MappedSuperclass
@Getter
@Setter
public abstract class BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Version
    @Column(nullable = false)
    private Long version;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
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
    private Boolean isDeleted;

    @Transient
    @JsonProperty("audit")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public AuditResponseDto getAudit() {
        return AuditMapper.toDto(this);
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
        if (isDeleted == null) {
            isDeleted = Boolean.FALSE;
        }
        UUID currentUserId = CurrentUserContext.getUserId();
        String currentUsername = resolveCurrentUsername();
        if (createdBy == null && currentUserId != null) {
            createdBy = currentUserId;
        }
        if (createdByUsername == null || createdByUsername.isBlank()) {
            createdByUsername = currentUsername;
        }
        if (currentUserId != null) {
            updatedBy = currentUserId;
        }
        updatedByUsername = currentUsername;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
        if (isDeleted == null) {
            isDeleted = Boolean.FALSE;
        }
        UUID currentUserId = CurrentUserContext.getUserId();
        if (currentUserId != null) {
            updatedBy = currentUserId;
        }
        updatedByUsername = resolveCurrentUsername();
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