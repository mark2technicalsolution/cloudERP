package com.mark2.hrms.leave.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.leave.dto.request.LeaveTypeRequest;
import com.mark2.hrms.leave.dto.response.LeaveTypeResponse;
import com.mark2.hrms.leave.entity.LeaveType;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface LeaveTypeMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    LeaveType toEntity(LeaveTypeRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(LeaveTypeRequest request, @MappingTarget LeaveType entity);

    LeaveTypeResponse toResponse(LeaveType entity);
}
