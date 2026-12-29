package com.mark2.hrms.org.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.org.dto.request.HrCompanySettingsRequest;
import com.mark2.hrms.org.dto.response.HrCompanySettingsResponse;
import com.mark2.hrms.org.entity.HrCompanySettings;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface HrCompanySettingsMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    HrCompanySettings toEntity(HrCompanySettingsRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(HrCompanySettingsRequest request, @MappingTarget HrCompanySettings entity);

    HrCompanySettingsResponse toResponse(HrCompanySettings entity);
}
