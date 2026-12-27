package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.EmployeeFaceProfileRequest;
import com.mark2.hrms.attendance.dto.response.EmployeeFaceProfileResponse;
import com.mark2.hrms.attendance.entity.EmployeeFaceProfile;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface EmployeeFaceProfileMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "embeddingEncrypted", ignore = true)
    EmployeeFaceProfile toEntity(EmployeeFaceProfileRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "embeddingEncrypted", ignore = true)
    void updateEntity(EmployeeFaceProfileRequest request, @MappingTarget EmployeeFaceProfile entity);

    EmployeeFaceProfileResponse toResponse(EmployeeFaceProfile entity);
}
