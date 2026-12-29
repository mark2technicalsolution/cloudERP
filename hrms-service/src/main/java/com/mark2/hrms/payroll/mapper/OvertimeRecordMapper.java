package com.mark2.hrms.payroll.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.payroll.dto.request.OvertimeRecordRequest;
import com.mark2.hrms.payroll.dto.response.OvertimeRecordResponse;
import com.mark2.hrms.payroll.entity.OvertimeRecord;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface OvertimeRecordMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    OvertimeRecord toEntity(OvertimeRecordRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(OvertimeRecordRequest request, @MappingTarget OvertimeRecord entity);

    OvertimeRecordResponse toResponse(OvertimeRecord entity);
}
