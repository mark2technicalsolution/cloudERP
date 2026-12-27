package com.mark2.hrms.payroll.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.payroll.dto.request.StatutoryRuleConfigRequest;
import com.mark2.hrms.payroll.dto.response.StatutoryRuleConfigResponse;
import com.mark2.hrms.payroll.entity.StatutoryRuleConfig;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface StatutoryRuleConfigMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    StatutoryRuleConfig toEntity(StatutoryRuleConfigRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(StatutoryRuleConfigRequest request, @MappingTarget StatutoryRuleConfig entity);

    StatutoryRuleConfigResponse toResponse(StatutoryRuleConfig entity);
}
