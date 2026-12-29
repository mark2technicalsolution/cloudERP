package com.mark2.hrms.employee.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.employee.dto.request.EmployeeDocumentRequest;
import com.mark2.hrms.employee.dto.response.EmployeeDocumentResponse;
import com.mark2.hrms.employee.entity.EmployeeDocument;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface EmployeeDocumentMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    EmployeeDocument toEntity(EmployeeDocumentRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(EmployeeDocumentRequest request, @MappingTarget EmployeeDocument entity);

    EmployeeDocumentResponse toResponse(EmployeeDocument entity);
}
