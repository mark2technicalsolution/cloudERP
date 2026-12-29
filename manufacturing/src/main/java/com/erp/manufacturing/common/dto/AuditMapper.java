package com.erp.manufacturing.common.dto;

import com.erp.manufacturing.common.entity.BaseEntity;
import com.erp.manufacturing.util.CurrentUserContext;

public final class AuditMapper {

    private AuditMapper() {}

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
