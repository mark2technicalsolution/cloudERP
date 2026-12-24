package com.mark2.hrms.attendance.service;

import com.mark2.hrms.attendance.dto.request.AttendancePunchRequest;
import com.mark2.hrms.attendance.dto.response.AttendancePunchResponse;
import com.mark2.hrms.attendance.entity.AttendancePunch;
import com.mark2.hrms.attendance.mapper.AttendancePunchMapper;
import com.mark2.hrms.attendance.repository.AttendancePunchRepository;
import com.mark2.hrms.common.enums.PunchSource;
import com.mark2.hrms.common.tenant.CompanyContextHolder;
import com.mark2.hrms.common.web.BusinessRuleException;
import com.mark2.hrms.common.web.PaginationMeta;
import com.mark2.hrms.common.web.ResourceNotFoundException;
import com.mark2.hrms.employee.entity.Employee;
import com.mark2.hrms.employee.repository.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AttendancePunchService {

    private final AttendancePunchRepository repository;
    private final AttendancePunchMapper mapper;
    private final EmployeeRepository employeeRepository;
    private final GeofenceValidationService geofenceValidationService;
    private final AttendanceEnrichmentHelper enrichmentHelper;
    private final AttendanceRollupService rollupService;

    @Transactional(readOnly = true)
    public Page<AttendancePunchResponse> list(int page, int size) {
        UUID companyId = CompanyContextHolder.requireCompanyId();
        log.debug("Listing attendance punches: companyId={}, page={}, size={}", companyId, page, size);
        Page<AttendancePunchResponse> responsePage = repository
                .findAllByCompanyId(companyId, PaginationMeta.toPageable(page, size))
                .map(mapper::toResponse);
        enrichmentHelper.enrichPunches(companyId, responsePage.getContent());
        return responsePage;
    }

    @Transactional(readOnly = true)
    public AttendancePunchResponse getById(UUID id) {
        UUID companyId = CompanyContextHolder.requireCompanyId();
        log.debug("Fetching attendance punch: companyId={}, id={}", companyId, id);
        AttendancePunch entity = repository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance punch not found: " + id));
        return enrichmentHelper.enrichPunch(companyId, mapper.toResponse(entity));
    }

    @Transactional
    public AttendancePunchResponse create(AttendancePunchRequest request) {
        UUID companyId = CompanyContextHolder.requireCompanyId();
        Optional<AttendancePunch> existing = repository.findByCompanyIdAndIdempotencyKey(companyId, request.getIdempotencyKey());
        if (existing.isPresent()) {
            log.debug("Duplicate attendance punch skipped via idempotencyKey: companyId={}, id={}",
                    companyId, existing.get().getId());
            return enrichmentHelper.enrichPunch(companyId, mapper.toResponse(existing.get()));
        }
        AttendancePunch entity = mapper.toEntity(request);
        entity.setCompanyId(companyId);

        if (request.getSource() == PunchSource.WEB_ESS || request.getSource() == PunchSource.MOBILE_ESS) {
            Employee employee = employeeRepository
                    .findByIdAndCompanyIdAndIsDeletedFalse(request.getEmployeeId(), companyId)
                    .orElseThrow(() -> new ResourceNotFoundException("Employee not found: " + request.getEmployeeId()));
            GeofenceValidationService.GeofenceResult geo = geofenceValidationService.validate(
                    companyId, employee, request.getBranchId(), request.getLatitude(), request.getLongitude());
            if (!geo.isAllowed()) {
                if ("LOCATION_REQUIRED".equals(geo.getReason())) {
                    throw new BusinessRuleException("GPS location is required for web/mobile ESS attendance punches.");
                }
                throw new BusinessRuleException(String.format(
                        "Punch rejected: you are %.0fm away from the allowed branch geofence (max %dm).",
                        geo.getDistanceMeters() != null ? geo.getDistanceMeters() : 0.0,
                        geo.getAllowedRadiusMeters() != null ? geo.getAllowedRadiusMeters() : 150));
            }
            if (entity.getBranchId() == null) {
                entity.setBranchId(geo.getBranchId());
            }
            entity.setDistanceMeters(geo.getDistanceMeters());
            entity.setGeofenceStatus(geo.getGeofenceStatus());
        }

        AttendancePunch saved = repository.save(entity);
        if (saved.getPunchTime() != null && !Boolean.TRUE.equals(saved.getIsDuplicateIgnored())) {
            var rolledUp = rollupService.rollupAttendanceForDate(
                    companyId, saved.getEmployeeId(), saved.getPunchTime().toLocalDate());
            if (rolledUp != null) {
                saved.setAttendanceRecordId(rolledUp.getId());
            }
        }
        log.info("Created attendance punch: companyId={}, id={}", companyId, saved.getId());
        return enrichmentHelper.enrichPunch(companyId, mapper.toResponse(saved));
    }
}
