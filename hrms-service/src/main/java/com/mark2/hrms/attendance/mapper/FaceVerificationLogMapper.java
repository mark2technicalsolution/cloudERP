package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.FaceVerificationLogRequest;
import com.mark2.hrms.attendance.dto.response.FaceVerificationLogResponse;
import com.mark2.hrms.attendance.entity.FaceVerificationLog;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface FaceVerificationLogMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    FaceVerificationLog toEntity(FaceVerificationLogRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    void updateEntity(FaceVerificationLogRequest request, @MappingTarget FaceVerificationLog entity);

    FaceVerificationLogResponse toResponse(FaceVerificationLog entity);
}
