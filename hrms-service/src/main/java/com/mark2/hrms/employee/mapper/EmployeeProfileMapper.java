package com.mark2.hrms.employee.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.employee.dto.request.EmployeeProfileRequest;
import com.mark2.hrms.employee.dto.response.EmployeeProfileResponse;
import com.mark2.hrms.employee.entity.EmployeeProfile;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface EmployeeProfileMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    EmployeeProfile toEntity(EmployeeProfileRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(EmployeeProfileRequest request, @MappingTarget EmployeeProfile entity);

    EmployeeProfileResponse toResponse(EmployeeProfile entity);
}
