package com.mark2.hrms.payroll.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.payroll.dto.request.SalaryStructureRequest;
import com.mark2.hrms.payroll.dto.response.SalaryStructureResponse;
import com.mark2.hrms.payroll.entity.SalaryStructure;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface SalaryStructureMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    SalaryStructure toEntity(SalaryStructureRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(SalaryStructureRequest request, @MappingTarget SalaryStructure entity);

    SalaryStructureResponse toResponse(SalaryStructure entity);
}
