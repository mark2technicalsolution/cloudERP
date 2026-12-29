package com.mark2.hrms.leave.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.leave.dto.request.HolidayRequest;
import com.mark2.hrms.leave.dto.response.HolidayResponse;
import com.mark2.hrms.leave.entity.Holiday;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface HolidayMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    Holiday toEntity(HolidayRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(HolidayRequest request, @MappingTarget Holiday entity);

    HolidayResponse toResponse(Holiday entity);
}
