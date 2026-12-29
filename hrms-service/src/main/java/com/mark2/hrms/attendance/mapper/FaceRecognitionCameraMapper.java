package com.mark2.hrms.attendance.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.attendance.dto.request.FaceRecognitionCameraRequest;
import com.mark2.hrms.attendance.dto.response.FaceRecognitionCameraResponse;
import com.mark2.hrms.attendance.entity.FaceRecognitionCamera;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface FaceRecognitionCameraMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "deviceSecretEncrypted", ignore = true)
    FaceRecognitionCamera toEntity(FaceRecognitionCameraRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    @Mapping(target = "deviceSecretEncrypted", ignore = true)
    void updateEntity(FaceRecognitionCameraRequest request, @MappingTarget FaceRecognitionCamera entity);

    @Mapping(
        target = "hasDeviceSecretConfigured",
        expression = "java(entity.getDeviceSecretEncrypted() != null && !entity.getDeviceSecretEncrypted().isBlank())"
    )
    FaceRecognitionCameraResponse toResponse(FaceRecognitionCamera entity);
}
