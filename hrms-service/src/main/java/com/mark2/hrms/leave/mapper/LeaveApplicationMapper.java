package com.mark2.hrms.leave.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.leave.dto.request.LeaveApplicationRequest;
import com.mark2.hrms.leave.dto.response.LeaveApplicationResponse;
import com.mark2.hrms.leave.entity.LeaveApplication;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface LeaveApplicationMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    LeaveApplication toEntity(LeaveApplicationRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(LeaveApplicationRequest request, @MappingTarget LeaveApplication entity);

    LeaveApplicationResponse toResponse(LeaveApplication entity);
}
