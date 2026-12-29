package com.mark2.hrms.leave.mapper;

import com.mark2.hrms.common.dto.AuditMapper;

import com.mark2.hrms.leave.dto.request.LeaveLedgerEntryRequest;
import com.mark2.hrms.leave.dto.response.LeaveLedgerEntryResponse;
import com.mark2.hrms.leave.entity.LeaveLedgerEntry;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Builder;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {AuditMapper.class}, componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, builder = @Builder(disableBuilder = true))
public interface LeaveLedgerEntryMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "companyId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    LeaveLedgerEntry toEntity(LeaveLedgerEntryRequest request);

    LeaveLedgerEntryResponse toResponse(LeaveLedgerEntry entity);
}
