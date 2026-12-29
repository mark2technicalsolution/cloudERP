package com.mark2.hrms.workforce.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.workforce.dto.request.WorkforceAllocationRequest;
import com.mark2.hrms.workforce.dto.response.WorkforceAllocationResponse;
import com.mark2.hrms.workforce.entity.WorkforceAllocation;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface WorkforceAllocationMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    WorkforceAllocation toEntity(WorkforceAllocationRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(WorkforceAllocationRequest request, @MappingTarget WorkforceAllocation entity);

    WorkforceAllocationResponse toResponse(WorkforceAllocation entity);
}
