package com.mark2.hrms.common.entity;

import com.mark2.hrms.common.dto.AuditMapper;
import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.config.security.CurrentUserContext;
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
import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@MappedSuperclass
public abstract class BaseTenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    /** External ref -> ERP_System (sso.company.id) */
    @Column(name = "company_id", nullable = false)
    private UUID companyId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_by_username")
    private String createdByUsername;

    @Column(name = "updated_by")
    private UUID updatedBy;

    @Column(name = "updated_by_username")
    private String updatedByUsername;

    @Transient
    @JsonProperty("audit")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public AuditResponseDto getAudit() {
        return AuditMapper.toDto(this);
    }

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;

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
        updatedAt = OffsetDateTime.now();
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
