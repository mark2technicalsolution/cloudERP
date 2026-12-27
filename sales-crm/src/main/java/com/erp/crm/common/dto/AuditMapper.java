package com.erp.crm.common.dto;

import com.erp.crm.common.entity.BaseEntity;
import com.erp.crm.common.security.CurrentUserContext;
import org.mapstruct.AfterMapping;
import org.mapstruct.MappingTarget;
import org.springframework.stereotype.Component;

@Component
public class AuditMapper {

    @AfterMapping
    public static void attachAudit(BaseEntity entity, @MappingTarget HasAudit dto) {
        applyAudit(entity, dto);
    }

    public static <T extends HasAudit> T applyAudit(BaseEntity entity, T dto) {
        if (entity == null || dto == null) {
            return dto;
        }
        dto.setCreatedBy(entity.getCreatedBy());
        dto.setUpdatedBy(entity.getUpdatedBy());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        dto.setAudit(toDto(entity));
        return dto;
    }

    public static AuditResponseDto toDto(BaseEntity entity) {
        if (entity == null) {
            return null;
        }

        AuditResponseDto dto = new AuditResponseDto();

        if (entity.getCreatedAt() != null || entity.getCreatedBy() != null || entity.getCreatedByUsername() != null) {
            String createdUsername = entity.getCreatedByUsername();
            if ((createdUsername == null || createdUsername.isBlank())
                    && entity.getCreatedBy() != null
                    && entity.getCreatedBy().equals(CurrentUserContext.getUserId())) {
                createdUsername = CurrentUserContext.getUsername();
            }

            dto.setCreated(AuditResponseDto.UserAction.builder()
                    .at(entity.getCreatedAt())
                    .by(AuditResponseDto.UserInfo.builder()
                            .id(entity.getCreatedBy())
                            .username(createdUsername)
                            .build())
                    .build());
        }

        if (entity.getUpdatedAt() != null || entity.getUpdatedBy() != null || entity.getUpdatedByUsername() != null) {
            String updatedUsername = entity.getUpdatedByUsername();
            if ((updatedUsername == null || updatedUsername.isBlank())
                    && entity.getUpdatedBy() != null
                    && entity.getUpdatedBy().equals(CurrentUserContext.getUserId())) {
                updatedUsername = CurrentUserContext.getUsername();
            }

            dto.setUpdated(AuditResponseDto.UserAction.builder()
                    .at(entity.getUpdatedAt())
                    .by(AuditResponseDto.UserInfo.builder()
                            .id(entity.getUpdatedBy())
                            .username(updatedUsername)
                            .build())
                    .build());
        }

        if (dto.getCreated() == null && dto.getUpdated() == null) {
            return null;
        }

        return dto;
    }
}
