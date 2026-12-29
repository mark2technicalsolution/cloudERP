package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.BiometricDeviceLogRequest;
import com.mark2.hrms.attendance.dto.response.BiometricDeviceLogResponse;
import com.mark2.hrms.attendance.entity.BiometricDeviceLog;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface BiometricDeviceLogMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    BiometricDeviceLog toEntity(BiometricDeviceLogRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    void updateEntity(BiometricDeviceLogRequest request, @MappingTarget BiometricDeviceLog entity);

    BiometricDeviceLogResponse toResponse(BiometricDeviceLog entity);
}
