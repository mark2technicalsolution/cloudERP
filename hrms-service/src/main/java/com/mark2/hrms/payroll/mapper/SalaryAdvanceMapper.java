package com.mark2.hrms.payroll.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.payroll.dto.request.SalaryAdvanceRequest;
import com.mark2.hrms.payroll.dto.response.SalaryAdvanceResponse;
import com.mark2.hrms.payroll.entity.SalaryAdvance;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface SalaryAdvanceMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    SalaryAdvance toEntity(SalaryAdvanceRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(SalaryAdvanceRequest request, @MappingTarget SalaryAdvance entity);

    SalaryAdvanceResponse toResponse(SalaryAdvance entity);
}
