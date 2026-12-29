package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.BiometricDeviceRequest;
import com.mark2.hrms.attendance.dto.response.BiometricDeviceResponse;
import com.mark2.hrms.attendance.entity.BiometricDevice;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface BiometricDeviceMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "apiKeyEncrypted", ignore = true)
    BiometricDevice toEntity(BiometricDeviceRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "apiKeyEncrypted", ignore = true)
    void updateEntity(BiometricDeviceRequest request, @MappingTarget BiometricDevice entity);

    @Mapping(
        target = "hasApiKeyConfigured",
        expression = "java(entity.getApiKeyEncrypted() != null && !entity.getApiKeyEncrypted().isBlank())"
    )
    BiometricDeviceResponse toResponse(BiometricDevice entity);
}
