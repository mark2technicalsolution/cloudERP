package com.mark2.hrms.attendance.service;

import com.mark2.hrms.attendance.controller.BiometricWebhookController;
import com.mark2.hrms.attendance.dto.request.AttendancePunchRequest;
import com.mark2.hrms.attendance.dto.request.BiometricWebhookPushRequest;
import com.mark2.hrms.attendance.dto.response.AttendancePunchResponse;
import com.mark2.hrms.attendance.dto.response.BiometricWebhookPushResponse;
import com.mark2.hrms.attendance.mapper.AttendancePunchMapper;
import com.mark2.hrms.attendance.entity.AttendancePunch;
import com.mark2.hrms.attendance.entity.AttendanceRecord;
import com.mark2.hrms.attendance.entity.BiometricDevice;
import com.mark2.hrms.attendance.entity.BiometricDeviceLog;
import com.mark2.hrms.attendance.entity.EmployeeBiometricMapping;
import com.mark2.hrms.attendance.repository.AttendancePunchRepository;
import com.mark2.hrms.attendance.repository.AttendanceRecordRepository;
import com.mark2.hrms.attendance.repository.BiometricDeviceLogRepository;
import com.mark2.hrms.attendance.repository.BiometricDeviceRepository;
import com.mark2.hrms.attendance.repository.EmployeeBiometricMappingRepository;
import com.mark2.hrms.common.enums.AttendanceStatus;
import com.mark2.hrms.common.enums.PunchSource;
import com.mark2.hrms.common.enums.PunchType;
import com.mark2.hrms.common.security.HrmsCryptoService;
import com.mark2.hrms.common.tenant.CompanyContextHolder;
import com.mark2.hrms.common.web.ApiResponse;
import com.mark2.hrms.employee.entity.Employee;
import com.mark2.hrms.employee.repository.EmployeeRepository;
import com.mark2.hrms.org.entity.Shift;
import com.mark2.hrms.org.repository.HrCompanySettingsRepository;
import com.mark2.hrms.org.repository.ShiftRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AttendanceRollupAndWebhookTest {

    @Mock private AttendancePunchRepository punchRepository;
    @Mock private AttendanceRecordRepository recordRepository;
    @Mock private EmployeeRepository employeeRepository;
    @Mock private ShiftRepository shiftRepository;
    @Mock private HrCompanySettingsRepository companySettingsRepository;

    @Mock private BiometricDeviceRepository deviceRepository;
    @Mock private EmployeeBiometricMappingRepository mappingRepository;
    @Mock private BiometricDeviceLogRepository deviceLogRepository;

    private AttendanceRollupService rollupService;
    private BiometricWebhookController webhookController;

    @BeforeEach
    void setUp() {
        rollupService = new AttendanceRollupService(
                punchRepository, recordRepository, employeeRepository, shiftRepository, companySettingsRepository);
        webhookController = new BiometricWebhookController(
                deviceRepository,
                mappingRepository,
                deviceLogRepository,
                punchRepository,
                rollupService,
                new HrmsCryptoService("test-master-key"),
                new ObjectMapper()
        );
    }

    @Test
    void rollupAttendanceForDate_computesWorkingHoursLateEarlyAndOvertime() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 8);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        Shift shift = Shift.builder()
                .code("DAY").name("Day Shift")
                .startTime(LocalTime.of(9, 0))
                .endTime(LocalTime.of(17, 0))
                .graceMinutes(15)
                .fullDayHours(new BigDecimal("8.00"))
                .halfDayHours(new BigDecimal("4.00"))
                .build();
        shift.setId(shiftId);

        Employee emp = Employee.builder().employeeCode("E1").firstName("Ravi").defaultShiftId(shiftId).build();
        emp.setId(empId);

        AttendancePunch inPunch = AttendancePunch.builder()
                .companyId(companyId).employeeId(empId)
                .punchTime(OffsetDateTime.of(workDate, LocalTime.of(9, 30), ist))
                .punchType(PunchType.IN).source(PunchSource.BIOMETRIC).idempotencyKey("k1").build();
        inPunch.setId(UUID.randomUUID());

        AttendancePunch outPunch = AttendancePunch.builder()
                .companyId(companyId).employeeId(empId)
                .punchTime(OffsetDateTime.of(workDate, LocalTime.of(18, 30), ist))
                .punchType(PunchType.OUT).source(PunchSource.BIOMETRIC).idempotencyKey("k2").build();
        outPunch.setId(UUID.randomUUID());

        when(punchRepository.findAllByCompanyIdAndEmployeeIdAndPunchTimeBetweenOrderByPunchTimeAsc(
                eq(companyId), eq(empId), any(), any())).thenReturn(List.of(inPunch, outPunch));
        when(employeeRepository.findByIdAndCompanyIdAndIsDeletedFalse(empId, companyId)).thenReturn(Optional.of(emp));
        when(shiftRepository.findByIdAndCompanyIdAndIsDeletedFalse(shiftId, companyId)).thenReturn(Optional.of(shift));
        when(recordRepository.findByCompanyIdAndEmployeeIdAndAttendanceDateAndIsDeletedFalse(companyId, empId, workDate))
                .thenReturn(Optional.empty());
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> {
            AttendanceRecord r = inv.getArgument(0);
            if (r.getId() == null) r.setId(UUID.randomUUID());
            return r;
        });

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getCheckInTime()).isEqualTo(inPunch.getPunchTime());
        assertThat(result.getCheckOutTime()).isEqualTo(outPunch.getPunchTime());
        assertThat(result.getWorkingHours()).isEqualByComparingTo("9.00");
        assertThat(result.getLateMinutes()).isEqualTo(30);
        assertThat(result.getEarlyDepartureMinutes()).isEqualTo(0);
        assertThat(result.getOvertimeHours()).isEqualByComparingTo("1.00");
        assertThat(result.getStatus()).isEqualTo(AttendanceStatus.LATE);
        assertThat(result.getIsMissingPunch()).isFalse();
    }

    @Test
    void biometricWebhookPush_ingestsMappedPunchLogsUnmappedAndTriggersRollup() {
        UUID companyId = UUID.randomUUID();
        UUID deviceId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 8);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        BiometricDevice device = BiometricDevice.builder()
                .deviceCode("BIO-GATE-1").deviceName("Main Gate").isActive(true).build();
        device.setId(deviceId);
        device.setCompanyId(companyId);

        EmployeeBiometricMapping mapping = EmployeeBiometricMapping.builder()
                .employeeId(empId).deviceId(deviceId).biometricUserId("101").isActive(true).build();

        BiometricWebhookPushRequest.PunchItem p1 = new BiometricWebhookPushRequest.PunchItem();
        p1.setBiometricUserId("101");
        p1.setPunchTime(OffsetDateTime.of(workDate, LocalTime.of(9, 5), ist));
        p1.setPunchType(PunchType.IN);
        p1.setIdempotencyKey("bio-101-in");

        BiometricWebhookPushRequest.PunchItem p2 = new BiometricWebhookPushRequest.PunchItem();
        p2.setBiometricUserId("999");
        p2.setPunchTime(OffsetDateTime.of(workDate, LocalTime.of(9, 10), ist));
        p2.setPunchType(PunchType.IN);
        p2.setIdempotencyKey("bio-999-in");

        BiometricWebhookPushRequest req = new BiometricWebhookPushRequest();
        req.setDeviceCode("BIO-GATE-1");
        req.setPunches(List.of(p1, p2));

        when(deviceRepository.findByDeviceCodeAndIsDeletedFalse("BIO-GATE-1")).thenReturn(Optional.of(device));
        when(deviceLogRepository.existsByCompanyIdAndIdempotencyKey(eq(companyId), anyString())).thenReturn(false);
        when(mappingRepository.findByCompanyIdAndDeviceIdAndBiometricUserIdAndIsActiveTrueAndIsDeletedFalse(
                companyId, deviceId, "101")).thenReturn(Optional.of(mapping));
        when(mappingRepository.findByCompanyIdAndDeviceIdAndBiometricUserIdAndIsActiveTrueAndIsDeletedFalse(
                companyId, deviceId, "999")).thenReturn(Optional.empty());
        when(mappingRepository.findFirstByCompanyIdAndBiometricUserIdAndIsActiveTrueAndIsDeletedFalse(
                companyId, "999")).thenReturn(Optional.empty());
        when(punchRepository.findByCompanyIdAndIdempotencyKey(companyId, "bio-101-in")).thenReturn(Optional.empty());
        when(punchRepository.save(any(AttendancePunch.class))).thenAnswer(inv -> {
            AttendancePunch p = inv.getArgument(0);
            if (p.getId() == null) p.setId(UUID.randomUUID());
            return p;
        });
        when(punchRepository.findAllByCompanyIdAndEmployeeIdAndPunchTimeBetweenOrderByPunchTimeAsc(
                eq(companyId), eq(empId), any(), any())).thenReturn(List.of());
        when(employeeRepository.findByIdAndCompanyIdAndIsDeletedFalse(empId, companyId)).thenReturn(Optional.empty());
        when(companySettingsRepository.findByCompanyId(companyId)).thenReturn(Optional.empty());
        when(recordRepository.findByCompanyIdAndEmployeeIdAndAttendanceDateAndIsDeletedFalse(companyId, empId, workDate))
                .thenReturn(Optional.empty());
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> {
            AttendanceRecord r = inv.getArgument(0);
            if (r.getId() == null) r.setId(UUID.randomUUID());
            return r;
        });

        ResponseEntity<ApiResponse<BiometricWebhookPushResponse>> resp = webhookController.push(null, null, req);

        assertThat(resp.getStatusCode().is2xxSuccessful()).isTrue();
        BiometricWebhookPushResponse body = resp.getBody().getData();
        assertThat(body.getReceivedCount()).isEqualTo(2);
        assertThat(body.getProcessedCount()).isEqualTo(1);
        assertThat(body.getFailedCount()).isEqualTo(1);
        assertThat(body.getErrors()).hasSize(1);
        verify(deviceLogRepository, times(2)).save(any(BiometricDeviceLog.class));
        verify(recordRepository, times(1)).save(any(AttendanceRecord.class));
    }

    private Shift buildDayShift(UUID shiftId) {
        Shift shift = Shift.builder()
                .code("DAY").name("Day Shift")
                .startTime(LocalTime.of(9, 0))
                .endTime(LocalTime.of(17, 0))
                .graceMinutes(15)
                .fullDayHours(new BigDecimal("8.00"))
                .halfDayHours(new BigDecimal("4.00"))
                .build();
        shift.setId(shiftId);
        return shift;
    }

    private AttendancePunch punch(UUID companyId, UUID empId, LocalDate date, LocalTime time, ZoneOffset offset, PunchType type, String key) {
        AttendancePunch p = AttendancePunch.builder()
                .companyId(companyId)
                .employeeId(empId)
                .punchTime(OffsetDateTime.of(date, time, offset))
                .punchType(type)
                .source(PunchSource.WEB_ESS)
                .idempotencyKey(key)
                .build();
        p.setId(UUID.randomUUID());
        return p;
    }

    private void stubRollupContext(UUID companyId, UUID empId, UUID shiftId, LocalDate workDate, List<AttendancePunch> punches) {
        Shift shift = buildDayShift(shiftId);
        Employee emp = Employee.builder().employeeCode("E1").firstName("Ravi").defaultShiftId(shiftId).build();
        emp.setId(empId);

        when(punchRepository.findAllByCompanyIdAndEmployeeIdAndPunchTimeBetweenOrderByPunchTimeAsc(
                eq(companyId), eq(empId), any(), any())).thenReturn(punches);
        when(employeeRepository.findByIdAndCompanyIdAndIsDeletedFalse(empId, companyId)).thenReturn(Optional.of(emp));
        when(shiftRepository.findByIdAndCompanyIdAndIsDeletedFalse(shiftId, companyId)).thenReturn(Optional.of(shift));
        when(recordRepository.findByCompanyIdAndEmployeeIdAndAttendanceDateAndIsDeletedFalse(companyId, empId, workDate))
                .thenReturn(Optional.empty());
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> {
            AttendanceRecord r = inv.getArgument(0);
            if (r.getId() == null) r.setId(UUID.randomUUID());
            return r;
        });
    }

    @Test
    void rollup_fullDayOnTime_setsPresentAndZeroLate() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        stubRollupContext(companyId, empId, shiftId, workDate, List.of(
                punch(companyId, empId, workDate, LocalTime.of(9, 5), ist, PunchType.IN, "fd-in"),
                punch(companyId, empId, workDate, LocalTime.of(17, 15), ist, PunchType.OUT, "fd-out")
        ));

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getStatus()).isEqualTo(AttendanceStatus.PRESENT);
        assertThat(result.getLateMinutes()).isEqualTo(0);
        assertThat(result.getIsMissingPunch()).isFalse();
        assertThat(result.getWorkingHours()).isEqualByComparingTo("8.17");
    }

    @Test
    void rollup_fullDayLate_setsLateAndPreservesLateMinutes() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        stubRollupContext(companyId, empId, shiftId, workDate, List.of(
                punch(companyId, empId, workDate, LocalTime.of(9, 45), ist, PunchType.IN, "fdl-in"),
                punch(companyId, empId, workDate, LocalTime.of(18, 0), ist, PunchType.OUT, "fdl-out")
        ));

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getStatus()).isEqualTo(AttendanceStatus.LATE);
        assertThat(result.getLateMinutes()).isEqualTo(45);
        assertThat(result.getIsMissingPunch()).isFalse();
        assertThat(result.getWorkingHours()).isEqualByComparingTo("8.25");
    }

    @Test
    void rollup_halfDayOnTime_setsHalfDay() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        stubRollupContext(companyId, empId, shiftId, workDate, List.of(
                punch(companyId, empId, workDate, LocalTime.of(9, 0), ist, PunchType.IN, "hdo-in"),
                punch(companyId, empId, workDate, LocalTime.of(13, 30), ist, PunchType.OUT, "hdo-out")
        ));

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getStatus()).isEqualTo(AttendanceStatus.HALF_DAY);
        assertThat(result.getLateMinutes()).isEqualTo(0);
        assertThat(result.getWorkingHours()).isEqualByComparingTo("4.50");
    }

    @Test
    void rollup_halfDayLate_preservesHalfDayAndLateMinutes() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        stubRollupContext(companyId, empId, shiftId, workDate, List.of(
                punch(companyId, empId, workDate, LocalTime.of(10, 0), ist, PunchType.IN, "hdl-in"),
                punch(companyId, empId, workDate, LocalTime.of(14, 30), ist, PunchType.OUT, "hdl-out")
        ));

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getStatus()).isEqualTo(AttendanceStatus.HALF_DAY);
        assertThat(result.getLateMinutes()).isEqualTo(60);
        assertThat(result.getWorkingHours()).isEqualByComparingTo("4.50");
        assertThat(result.getIsMissingPunch()).isFalse();
    }

    @Test
    void rollup_inOnly_flagsMissingPunchOutWithoutHalfDayClassification() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);
        AttendancePunch inPunch = punch(companyId, empId, workDate, LocalTime.of(9, 10), ist, PunchType.IN, "in-only");

        stubRollupContext(companyId, empId, shiftId, workDate, List.of(inPunch));

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getIsMissingPunch()).isTrue();
        assertThat(result.getCheckInTime()).isEqualTo(inPunch.getPunchTime());
        assertThat(result.getCheckOutTime()).isNull();
        assertThat(result.getStatus()).isNotEqualTo(AttendanceStatus.HALF_DAY);
        assertThat(result.getWorkingHours()).isEqualByComparingTo("0.00");
    }

    @Test
    void rollup_outOnly_neverTreatsOutAsInAndPreservesCheckOutTime() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);
        AttendancePunch outPunch = punch(companyId, empId, workDate, LocalTime.of(17, 5), ist, PunchType.OUT, "out-only");

        stubRollupContext(companyId, empId, shiftId, workDate, List.of(outPunch));

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getIsMissingPunch()).isTrue();
        assertThat(result.getCheckInTime()).isNull();
        assertThat(result.getCheckInSource()).isNull();
        assertThat(result.getCheckOutTime()).isEqualTo(outPunch.getPunchTime());
        assertThat(result.getCheckOutSource()).isEqualTo(PunchSource.WEB_ESS);
        assertThat(result.getStatus()).isNotEqualTo(AttendanceStatus.HALF_DAY);
        assertThat(result.getWorkingHours()).isEqualByComparingTo("0.00");
    }

    @Test
    void manualPunchCreate_triggersRollupAndIdempotentDuplicateSkipsDuplicateRollup() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        AttendancePunchMapper punchMapper = mock(AttendancePunchMapper.class);
        GeofenceValidationService geofenceValidationService = mock(GeofenceValidationService.class);
        AttendanceEnrichmentHelper enrichmentHelper = mock(AttendanceEnrichmentHelper.class);
        AttendancePunchService punchService = new AttendancePunchService(
                punchRepository, punchMapper, employeeRepository, geofenceValidationService, enrichmentHelper, rollupService);

        AttendancePunchRequest req = AttendancePunchRequest.builder()
                .employeeId(empId)
                .punchTime(OffsetDateTime.of(workDate, LocalTime.of(9, 0), ist))
                .punchType(PunchType.IN)
                .source(PunchSource.MANUAL)
                .idempotencyKey("manual-key-1")
                .build();

        AttendancePunch mapped = punch(companyId, empId, workDate, LocalTime.of(9, 0), ist, PunchType.IN, "manual-key-1");
        AttendancePunchResponse respDto = AttendancePunchResponse.builder().id(mapped.getId()).employeeId(empId).build();

        when(punchRepository.findByCompanyIdAndIdempotencyKey(companyId, "manual-key-1")).thenReturn(Optional.empty());
        when(punchMapper.toEntity(req)).thenReturn(mapped);
        when(punchRepository.save(any(AttendancePunch.class))).thenAnswer(inv -> inv.getArgument(0));
        when(punchMapper.toResponse(any(AttendancePunch.class))).thenReturn(respDto);
        when(enrichmentHelper.enrichPunch(eq(companyId), any(AttendancePunchResponse.class))).thenReturn(respDto);
        stubRollupContext(companyId, empId, shiftId, workDate, List.of(mapped));

        CompanyContextHolder.setCompanyId(companyId);
        try {
            AttendancePunchResponse created = punchService.create(req);
            assertThat(created).isNotNull();
            verify(recordRepository, times(1)).save(any(AttendanceRecord.class));

            // Repeated identical idempotency key must not trigger another rollup
            when(punchRepository.findByCompanyIdAndIdempotencyKey(companyId, "manual-key-1")).thenReturn(Optional.of(mapped));
            punchService.create(req);
            verify(recordRepository, times(1)).save(any(AttendanceRecord.class));
        } finally {
            CompanyContextHolder.clear();
        }
    }

    @Test
    void rollup_ongoingShift_doesNotFlagMissingPunchBeforeShiftEnd() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);
        OffsetDateTime nowIst = OffsetDateTime.now(ist);
        LocalDate workDate = nowIst.toLocalDate();

        Shift shift = Shift.builder()
                .code("LONG").name("Ongoing Shift")
                .startTime(nowIst.minusHours(1).toLocalTime())
                .endTime(nowIst.plusHours(4).toLocalTime())
                .isNightShift(nowIst.plusHours(4).toLocalDate().isAfter(workDate))
                .graceMinutes(15)
                .fullDayHours(new BigDecimal("8.00"))
                .halfDayHours(new BigDecimal("4.00"))
                .build();
        shift.setId(shiftId);

        Employee emp = Employee.builder().employeeCode("E1").firstName("Ravi").defaultShiftId(shiftId).build();
        emp.setId(empId);

        AttendancePunch inPunch = punch(companyId, empId, workDate, nowIst.minusMinutes(30).toLocalTime(), ist, PunchType.IN, "ongoing-in");
        when(punchRepository.findAllByCompanyIdAndEmployeeIdAndPunchTimeBetweenOrderByPunchTimeAsc(
                eq(companyId), eq(empId), any(), any())).thenReturn(List.of(inPunch));
        when(employeeRepository.findByIdAndCompanyIdAndIsDeletedFalse(empId, companyId)).thenReturn(Optional.of(emp));
        when(shiftRepository.findByIdAndCompanyIdAndIsDeletedFalse(shiftId, companyId)).thenReturn(Optional.of(shift));
        when(recordRepository.findByCompanyIdAndEmployeeIdAndAttendanceDateAndIsDeletedFalse(companyId, empId, workDate))
                .thenReturn(Optional.empty());
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> {
            AttendanceRecord r = inv.getArgument(0);
            if (r.getId() == null) r.setId(UUID.randomUUID());
            return r;
        });

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getIsMissingPunch()).isFalse();
        assertThat(result.getCheckInTime()).isEqualTo(inPunch.getPunchTime());
        assertThat(result.getCheckOutTime()).isNull();
    }

    @Test
    void rollup_overnightShift_pairsNextDayOutPunchWithShiftWorkDate() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        Shift nightShift = Shift.builder()
                .code("NIGHT").name("Night Shift")
                .startTime(LocalTime.of(22, 0))
                .endTime(LocalTime.of(6, 0))
                .isNightShift(true)
                .graceMinutes(15)
                .fullDayHours(new BigDecimal("8.00"))
                .halfDayHours(new BigDecimal("4.00"))
                .build();
        nightShift.setId(shiftId);

        Employee emp = Employee.builder().employeeCode("E1").firstName("Ravi").defaultShiftId(shiftId).build();
        emp.setId(empId);

        AttendancePunch inPunch = punch(companyId, empId, workDate, LocalTime.of(22, 0), ist, PunchType.IN, "night-in");
        AttendancePunch outPunch = punch(companyId, empId, workDate.plusDays(1), LocalTime.of(6, 0), ist, PunchType.OUT, "night-out");

        when(punchRepository.findAllByCompanyIdAndEmployeeIdAndPunchTimeBetweenOrderByPunchTimeAsc(
                eq(companyId), eq(empId), any(), any())).thenReturn(List.of(inPunch, outPunch));
        when(employeeRepository.findByIdAndCompanyIdAndIsDeletedFalse(empId, companyId)).thenReturn(Optional.of(emp));
        when(shiftRepository.findByIdAndCompanyIdAndIsDeletedFalse(shiftId, companyId)).thenReturn(Optional.of(nightShift));
        when(recordRepository.findByCompanyIdAndEmployeeIdAndAttendanceDateAndIsDeletedFalse(companyId, empId, workDate))
                .thenReturn(Optional.empty());
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> {
            AttendanceRecord r = inv.getArgument(0);
            if (r.getId() == null) r.setId(UUID.randomUUID());
            return r;
        });

        AttendanceRecord result = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(result.getIsMissingPunch()).isFalse();
        assertThat(result.getCheckInTime()).isEqualTo(inPunch.getPunchTime());
        assertThat(result.getCheckOutTime()).isEqualTo(outPunch.getPunchTime());
        assertThat(result.getWorkingHours()).isEqualByComparingTo("8.00");
        assertThat(result.getStatus()).isEqualTo(AttendanceStatus.PRESENT);
    }

    @Test
    void manualPunchRegularization_addingMissingOutPunchClearsMissingFlag() {
        UUID companyId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate workDate = LocalDate.of(2026, 12, 10);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        AttendancePunch inPunch = punch(companyId, empId, workDate, LocalTime.of(9, 0), ist, PunchType.IN, "reg-in");
        AttendancePunch outPunch = punch(companyId, empId, workDate, LocalTime.of(17, 30), ist, PunchType.OUT, "reg-out");
        AttendanceRecord existingUnresolved = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(workDate)
                .checkInTime(inPunch.getPunchTime()).checkOutTime(null).isMissingPunch(true)
                .status(AttendanceStatus.PRESENT).build();
        existingUnresolved.setId(UUID.randomUUID());
        existingUnresolved.setCompanyId(companyId);

        Shift shift = buildDayShift(shiftId);
        Employee emp = Employee.builder().employeeCode("E1").firstName("Ravi").defaultShiftId(shiftId).build();
        emp.setId(empId);

        when(punchRepository.findAllByCompanyIdAndEmployeeIdAndPunchTimeBetweenOrderByPunchTimeAsc(
                eq(companyId), eq(empId), any(), any())).thenReturn(List.of(inPunch, outPunch));
        when(employeeRepository.findByIdAndCompanyIdAndIsDeletedFalse(empId, companyId)).thenReturn(Optional.of(emp));
        when(shiftRepository.findByIdAndCompanyIdAndIsDeletedFalse(shiftId, companyId)).thenReturn(Optional.of(shift));
        when(recordRepository.findByCompanyIdAndEmployeeIdAndAttendanceDateAndIsDeletedFalse(companyId, empId, workDate))
                .thenReturn(Optional.of(existingUnresolved));
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> inv.getArgument(0));

        AttendanceRecord regularized = rollupService.rollupAttendanceForDate(companyId, empId, workDate);

        assertThat(regularized.getIsMissingPunch()).isFalse();
        assertThat(regularized.getCheckOutTime()).isEqualTo(outPunch.getPunchTime());
        assertThat(regularized.getWorkingHours()).isEqualByComparingTo("8.50");
        assertThat(regularized.getStatus()).isEqualTo(AttendanceStatus.PRESENT);
    }
}
