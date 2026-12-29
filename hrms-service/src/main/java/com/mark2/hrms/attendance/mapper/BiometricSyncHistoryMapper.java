package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.BiometricSyncHistoryRequest;
import com.mark2.hrms.attendance.dto.response.BiometricSyncHistoryResponse;
import com.mark2.hrms.attendance.entity.BiometricSyncHistory;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface BiometricSyncHistoryMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    BiometricSyncHistory toEntity(BiometricSyncHistoryRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    void updateEntity(BiometricSyncHistoryRequest request, @MappingTarget BiometricSyncHistory entity);

    BiometricSyncHistoryResponse toResponse(BiometricSyncHistory entity);
}
