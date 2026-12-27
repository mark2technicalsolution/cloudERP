package com.mark2.hrms.employee.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.employee.dto.request.EmployeeRequest;
import com.mark2.hrms.employee.dto.response.EmployeeResponse;
import com.mark2.hrms.employee.entity.Employee;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface EmployeeMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "panEncrypted", ignore = true)
    @Mapping(target = "bankAccountEncrypted", ignore = true)
    Employee toEntity(EmployeeRequest request);

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "panEncrypted", ignore = true)
    @Mapping(target = "bankAccountEncrypted", ignore = true)
    void updateEntity(EmployeeRequest request, @MappingTarget Employee entity);

    @Mapping(target = "branchName", source = "branch.name")
    @Mapping(target = "departmentName", source = "department.name")
    @Mapping(target = "designationTitle", source = "designation.title")
    @Mapping(target = "panMasked", ignore = true)
    @Mapping(target = "bankAccountMasked", ignore = true)
    EmployeeResponse toResponse(Employee entity);
}
