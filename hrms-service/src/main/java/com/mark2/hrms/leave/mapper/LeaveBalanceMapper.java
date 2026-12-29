package com.mark2.hrms.leave.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.leave.dto.request.LeaveBalanceRequest;
import com.mark2.hrms.leave.dto.response.LeaveBalanceResponse;
import com.mark2.hrms.leave.entity.LeaveBalance;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface LeaveBalanceMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    LeaveBalance toEntity(LeaveBalanceRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(LeaveBalanceRequest request, @MappingTarget LeaveBalance entity);

    LeaveBalanceResponse toResponse(LeaveBalance entity);
}
