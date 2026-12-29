package com.mark2.hrms.ess.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.ess.dto.request.HrAnnouncementRequest;
import com.mark2.hrms.ess.dto.response.HrAnnouncementResponse;
import com.mark2.hrms.ess.entity.HrAnnouncement;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface HrAnnouncementMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    HrAnnouncement toEntity(HrAnnouncementRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "isDeleted", ignore = true)
    void updateEntity(HrAnnouncementRequest request, @MappingTarget HrAnnouncement entity);

    HrAnnouncementResponse toResponse(HrAnnouncement entity);
}
