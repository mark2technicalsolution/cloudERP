package com.mark2.hrms.attendance.service;

import com.mark2.hrms.attendance.entity.AttendancePunch;
import com.mark2.hrms.attendance.entity.AttendanceRecord;
import com.mark2.hrms.attendance.repository.AttendancePunchRepository;
import com.mark2.hrms.attendance.repository.AttendanceRecordRepository;
import com.mark2.hrms.common.enums.AttendanceStatus;
import com.mark2.hrms.common.enums.PunchType;
import com.mark2.hrms.employee.entity.Employee;
import com.mark2.hrms.employee.repository.EmployeeRepository;
import com.mark2.hrms.integration.notification.HrNotificationService;
import com.mark2.hrms.org.entity.Branch;
import com.mark2.hrms.org.entity.HrCompanySettings;
import com.mark2.hrms.org.entity.Shift;
import com.mark2.hrms.org.repository.BranchRepository;
import com.mark2.hrms.org.repository.HrCompanySettingsRepository;
import com.mark2.hrms.org.repository.ShiftRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AttendanceRollupService {

    private static final BigDecimal SIXTY = new BigDecimal("60");
    private static final BigDecimal DEFAULT_FULL_DAY = new BigDecimal("8.00");
    private static final BigDecimal DEFAULT_HALF_DAY = new BigDecimal("4.00");

    private final AttendancePunchRepository punchRepository;
    private final AttendanceRecordRepository recordRepository;
    private final EmployeeRepository employeeRepository;
    private final ShiftRepository shiftRepository;
    private final HrCompanySettingsRepository companySettingsRepository;

    @Autowired(required = false)
    @Lazy
    private HrNotificationService hrNotificationService;

    @Autowired(required = false)
    private BranchRepository branchRepository;

    @Transactional
    public AttendanceRecord rollupAttendanceForDate(UUID companyId, UUID employeeId, LocalDate workDate) {
        Employee employee = employeeRepository.findByIdAndCompanyIdAndIsDeletedFalse(employeeId, companyId).orElse(null);
        Shift shift = resolveShift(companyId, employee);
        ZoneId employeeZone = resolveEmployeeZone(companyId, employee);

        LocalTime shiftStart = shift != null ? shift.getStartTime() : LocalTime.of(9, 0);
        LocalTime shiftEnd = shift != null ? shift.getEndTime() : LocalTime.of(18, 0);
        int graceMinutes = shift != null && shift.getGraceMinutes() != null ? shift.getGraceMinutes() : 15;
        BigDecimal fullDayHours = shift != null && shift.getFullDayHours() != null ? shift.getFullDayHours() : DEFAULT_FULL_DAY;
        BigDecimal halfDayHours = shift != null && shift.getHalfDayHours() != null ? shift.getHalfDayHours() : DEFAULT_HALF_DAY;

        boolean isNightShift = (shift != null && Boolean.TRUE.equals(shift.getIsNightShift())) || shiftEnd.isBefore(shiftStart);
        ZonedDateTime shiftStartZdt = ZonedDateTime.of(workDate, shiftStart, employeeZone);
        ZonedDateTime shiftEndZdt = ZonedDateTime.of(isNightShift ? workDate.plusDays(1) : workDate, shiftEnd, employeeZone);

        OffsetDateTime windowStart = workDate.minusDays(1).atStartOfDay(employeeZone).toOffsetDateTime();
        OffsetDateTime windowEnd = workDate.plusDays(2).atStartOfDay(employeeZone).toOffsetDateTime();

        List<AttendancePunch> punches = punchRepository
                .findAllByCompanyIdAndEmployeeIdAndPunchTimeBetweenOrderByPunchTimeAsc(
                        companyId, employeeId, windowStart, windowEnd)
                .stream()
                .filter(p -> !Boolean.TRUE.equals(p.getIsDuplicateIgnored()))
                .filter(p -> belongsToShiftWorkDate(p, workDate, employeeZone, isNightShift, shiftStartZdt, shiftEndZdt))
                .toList();

        AttendanceRecord record = recordRepository
                .findByCompanyIdAndEmployeeIdAndAttendanceDateAndIsDeletedFalse(companyId, employeeId, workDate)
                .orElseGet(() -> AttendanceRecord.builder()
                        .employeeId(employeeId)
                        .attendanceDate(workDate)
                        .build());
        record.setCompanyId(companyId);
        if (employee != null) {
            record.setBranchId(employee.getBranchId());
        }
        if (shift != null) {
            record.setShiftId(shift.getId());
        }

        if (punches.isEmpty()) {
            record.setTotalPunchCount(0);
            record.setIsMissingPunch(false);
            record.setWorkingHours(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            record.setOvertimeHours(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            record.setLateMinutes(0);
            record.setEarlyDepartureMinutes(0);
            record.setStatus(AttendanceStatus.ABSENT);
            return recordRepository.save(record);
        }

        OffsetDateTime shiftStartAt = shiftStartZdt.toOffsetDateTime();
        OffsetDateTime shiftEndAt = shiftEndZdt.toOffsetDateTime();
        record.setShiftStartAt(shiftStartAt);
        record.setShiftEndAt(shiftEndAt);

        AttendancePunch checkInPunch = punches.stream()
                .filter(p -> p.getPunchType() == PunchType.IN)
                .findFirst()
                .orElseGet(() -> punches.stream()
                        .filter(p -> p.getPunchType() != PunchType.OUT)
                        .findFirst()
                        .orElse(null));

        AttendancePunch checkOutPunch = null;
        for (int i = punches.size() - 1; i >= 0; i--) {
            AttendancePunch p = punches.get(i);
            if (p.getPunchType() == PunchType.OUT && (checkInPunch == null || !p.getId().equals(checkInPunch.getId()))) {
                checkOutPunch = p;
                break;
            }
        }
        if (checkOutPunch == null && checkInPunch != null && punches.size() > 1) {
            AttendancePunch last = punches.get(punches.size() - 1);
            if (!last.getId().equals(checkInPunch.getId())) {
                checkOutPunch = last;
            }
        }

        record.setTotalPunchCount(punches.size());

        if (checkInPunch == null) {
            // OUT-only punch: never treat OUT as check-in; preserve actual OUT timestamp and flag missing IN
            record.setCheckInTime(null);
            record.setCheckInSource(null);
            record.setLateMinutes(0);
            record.setCheckOutTime(checkOutPunch != null ? checkOutPunch.getPunchTime() : null);
            record.setCheckOutSource(checkOutPunch != null ? checkOutPunch.getSource() : null);
            record.setIsMissingPunch(true);
            record.setWorkingHours(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            record.setOvertimeHours(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            int earlyMinutes = 0;
            if (checkOutPunch != null && checkOutPunch.getPunchTime().isBefore(shiftEndAt)) {
                earlyMinutes = (int) Duration.between(checkOutPunch.getPunchTime(), shiftEndAt).toMinutes();
            }
            record.setEarlyDepartureMinutes(Math.max(0, earlyMinutes));
            record.setStatus(AttendanceStatus.PRESENT);
        } else {
            record.setCheckInTime(checkInPunch.getPunchTime());
            record.setCheckInSource(checkInPunch.getSource());

            int lateMinutes = 0;
            OffsetDateTime graceCutoff = shiftStartAt.plusMinutes(graceMinutes);
            if (checkInPunch.getPunchTime().isAfter(graceCutoff)) {
                lateMinutes = (int) Duration.between(shiftStartAt, checkInPunch.getPunchTime()).toMinutes();
            }
            record.setLateMinutes(Math.max(0, lateMinutes));

            if (checkOutPunch == null || checkOutPunch.getPunchTime().isBefore(checkInPunch.getPunchTime())) {
                boolean isOngoingShift = OffsetDateTime.now(employeeZone).isBefore(shiftEndAt);
                record.setCheckOutTime(null);
                record.setCheckOutSource(null);
                record.setIsMissingPunch(!isOngoingShift);
                record.setWorkingHours(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
                record.setOvertimeHours(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
                record.setEarlyDepartureMinutes(0);
                record.setStatus(lateMinutes > 0 ? AttendanceStatus.LATE : AttendanceStatus.PRESENT);
            } else {
                record.setCheckOutTime(checkOutPunch.getPunchTime());
                record.setCheckOutSource(checkOutPunch.getSource());
                record.setIsMissingPunch(false);

                long workedMinutes = Duration.between(checkInPunch.getPunchTime(), checkOutPunch.getPunchTime()).toMinutes();
                BigDecimal workingHours = BigDecimal.valueOf(workedMinutes)
                        .divide(SIXTY, 2, RoundingMode.HALF_UP);
                record.setWorkingHours(workingHours);

                int earlyMinutes = 0;
                if (checkOutPunch.getPunchTime().isBefore(shiftEndAt)) {
                    earlyMinutes = (int) Duration.between(checkOutPunch.getPunchTime(), shiftEndAt).toMinutes();
                }
                record.setEarlyDepartureMinutes(Math.max(0, earlyMinutes));

                BigDecimal overtimeHours = workingHours.subtract(fullDayHours).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
                record.setOvertimeHours(overtimeHours);

                // Half-day worked hours take precedence over late-arrival status; lateMinutes remains preserved
                if (workingHours.compareTo(fullDayHours) < 0) {
                    record.setStatus(AttendanceStatus.HALF_DAY);
                } else if (lateMinutes > 0) {
                    record.setStatus(AttendanceStatus.LATE);
                } else {
                    record.setStatus(AttendanceStatus.PRESENT);
                }
            }
        }

        AttendanceRecord saved = recordRepository.save(record);
        for (AttendancePunch punch : punches) {
            if (!saved.getId().equals(punch.getAttendanceRecordId())) {
                punch.setAttendanceRecordId(saved.getId());
                punchRepository.save(punch);
            }
        }
        if (hrNotificationService != null) {
            String anomalyType = null;
            if (Boolean.TRUE.equals(saved.getIsMissingPunch())) {
                anomalyType = "MISSING_PUNCH";
            } else if (saved.getLateMinutes() != null && saved.getLateMinutes() > 0) {
                anomalyType = "LATE_ARRIVAL";
            } else if (saved.getEarlyDepartureMinutes() != null && saved.getEarlyDepartureMinutes() > 0) {
                anomalyType = "EARLY_DEPARTURE";
            }
            if (anomalyType != null) {
                hrNotificationService.enqueueAttendanceAnomaly(saved, anomalyType);
            }
        }
        log.info("Rolled up attendance: companyId={}, employeeId={}, date={}, workingHours={}, lateMinutes={}, earlyMinutes={}, overtimeHours={}, status={}",
                companyId, employeeId, workDate, saved.getWorkingHours(), saved.getLateMinutes(),
                saved.getEarlyDepartureMinutes(), saved.getOvertimeHours(), saved.getStatus());
        return saved;
    }

    private ZoneId resolveEmployeeZone(UUID companyId, Employee employee) {
        if (employee != null && employee.getBranchId() != null && branchRepository != null) {
            Optional<Branch> branchOpt = branchRepository.findByIdAndCompanyIdAndIsDeletedFalse(employee.getBranchId(), companyId);
            if (branchOpt.isPresent() && branchOpt.get().getTimezone() != null && !branchOpt.get().getTimezone().isBlank()) {
                try {
                    return ZoneId.of(branchOpt.get().getTimezone().trim());
                } catch (Exception ignored) {
                    // Fall back to default IST timezone
                }
            }
        }
        return ZoneId.of("Asia/Kolkata");
    }

    private boolean belongsToShiftWorkDate(AttendancePunch punch,
                                           LocalDate workDate,
                                           ZoneId employeeZone,
                                           boolean isNightShift,
                                           ZonedDateTime shiftStartZdt,
                                           ZonedDateTime shiftEndZdt) {
        ZonedDateTime punchZdt = punch.getPunchTime().atZoneSameInstant(employeeZone);
        LocalDate punchDate = punchZdt.toLocalDate();
        if (!isNightShift) {
            return punchDate.equals(workDate);
        }
        if (punchDate.equals(workDate)) {
            return punch.getPunchType() != PunchType.OUT || !punchZdt.isBefore(shiftStartZdt.minusHours(2));
        }
        if (punchDate.equals(workDate.plusDays(1))) {
            return punch.getPunchType() != PunchType.IN && !punchZdt.isAfter(shiftEndZdt.plusHours(6));
        }
        return false;
    }

    private Shift resolveShift(UUID companyId, Employee employee) {
        UUID shiftId = employee != null ? employee.getDefaultShiftId() : null;
        if (shiftId == null) {
            shiftId = companySettingsRepository.findByCompanyId(companyId)
                    .map(HrCompanySettings::getDefaultShiftId)
                    .orElse(null);
        }
        if (shiftId == null) return null;
        return shiftRepository.findByIdAndCompanyIdAndIsDeletedFalse(shiftId, companyId).orElse(null);
    }
}
