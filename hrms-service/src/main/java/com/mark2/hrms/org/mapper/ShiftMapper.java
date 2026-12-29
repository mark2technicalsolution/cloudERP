package com.mark2.hrms.org.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.org.dto.request.ShiftRequest;
import com.mark2.hrms.org.dto.response.ShiftResponse;
import com.mark2.hrms.org.entity.Shift;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface ShiftMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    Shift toEntity(ShiftRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(ShiftRequest request, @MappingTarget Shift entity);

    ShiftResponse toResponse(Shift entity);
}
