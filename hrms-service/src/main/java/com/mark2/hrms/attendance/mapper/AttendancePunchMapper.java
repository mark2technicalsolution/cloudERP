package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.AttendancePunchRequest;
import com.mark2.hrms.attendance.dto.response.AttendancePunchResponse;
import com.mark2.hrms.attendance.entity.AttendancePunch;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface AttendancePunchMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    AttendancePunch toEntity(AttendancePunchRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    void updateEntity(AttendancePunchRequest request, @MappingTarget AttendancePunch entity);

    AttendancePunchResponse toResponse(AttendancePunch entity);
}
