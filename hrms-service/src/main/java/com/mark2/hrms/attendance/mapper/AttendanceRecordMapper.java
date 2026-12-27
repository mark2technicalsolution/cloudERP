package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.AttendanceRecordRequest;
import com.mark2.hrms.attendance.dto.response.AttendanceRecordResponse;
import com.mark2.hrms.attendance.entity.AttendanceRecord;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface AttendanceRecordMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    AttendanceRecord toEntity(AttendanceRecordRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(AttendanceRecordRequest request, @MappingTarget AttendanceRecord entity);

    AttendanceRecordResponse toResponse(AttendanceRecord entity);
}
