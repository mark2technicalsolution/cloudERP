package com.mark2.hrms.ess.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.ess.dto.request.HrRequestRequest;
import com.mark2.hrms.ess.dto.response.HrRequestResponse;
import com.mark2.hrms.ess.entity.HrRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface HrRequestMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    HrRequest toEntity(HrRequestRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(HrRequestRequest request, @MappingTarget HrRequest entity);

    HrRequestResponse toResponse(HrRequest entity);
}
