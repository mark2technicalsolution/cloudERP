package com.mark2.hrms.employee.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.employee.dto.request.EmployeeEmploymentHistoryRequest;
import com.mark2.hrms.employee.dto.response.EmployeeEmploymentHistoryResponse;
import com.mark2.hrms.employee.entity.EmployeeEmploymentHistory;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface EmployeeEmploymentHistoryMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    EmployeeEmploymentHistory toEntity(EmployeeEmploymentHistoryRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    void updateEntity(EmployeeEmploymentHistoryRequest request, @MappingTarget EmployeeEmploymentHistory entity);

    EmployeeEmploymentHistoryResponse toResponse(EmployeeEmploymentHistory entity);
}
