package com.mark2.hrms.payroll.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.payroll.dto.request.PayrollAccountingPostingRequest;
import com.mark2.hrms.payroll.dto.response.PayrollAccountingPostingResponse;
import com.mark2.hrms.payroll.entity.PayrollAccountingPosting;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface PayrollAccountingPostingMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    PayrollAccountingPosting toEntity(PayrollAccountingPostingRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(PayrollAccountingPostingRequest request, @MappingTarget PayrollAccountingPosting entity);

    PayrollAccountingPostingResponse toResponse(PayrollAccountingPosting entity);
}
