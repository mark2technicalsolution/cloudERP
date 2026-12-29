package com.mark2.hrms.leave.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.leave.dto.request.LeavePolicyRequest;
import com.mark2.hrms.leave.dto.response.LeavePolicyResponse;
import com.mark2.hrms.leave.entity.LeavePolicy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface LeavePolicyMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    LeavePolicy toEntity(LeavePolicyRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(LeavePolicyRequest request, @MappingTarget LeavePolicy entity);

    LeavePolicyResponse toResponse(LeavePolicy entity);
}
