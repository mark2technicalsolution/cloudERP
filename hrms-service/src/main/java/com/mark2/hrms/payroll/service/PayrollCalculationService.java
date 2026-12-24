package com.mark2.hrms.payroll.service;

import com.mark2.hrms.attendance.entity.AttendanceRecord;
import com.mark2.hrms.attendance.repository.AttendanceRecordRepository;
import com.mark2.hrms.common.audit.HrmsAuditLogWriter;
import com.mark2.hrms.common.code.CodeEntityType;
import com.mark2.hrms.common.code.CodeGeneratorService;
import com.mark2.hrms.common.enums.*;
import com.mark2.hrms.common.tenant.CompanyContextHolder;
import com.mark2.hrms.common.web.BusinessRuleException;
import com.mark2.hrms.common.web.ResourceNotFoundException;
import com.mark2.hrms.common.web.UnresolvedAttendanceException;
import com.mark2.hrms.config.security.CurrentUserContext;
import com.mark2.hrms.employee.entity.Employee;
import com.mark2.hrms.employee.repository.EmployeeRepository;
import com.mark2.hrms.integration.notification.HrNotificationService;
import com.mark2.hrms.leave.entity.LeaveApplication;
import com.mark2.hrms.leave.entity.LeaveType;
import com.mark2.hrms.leave.repository.LeaveApplicationRepository;
import com.mark2.hrms.leave.repository.LeaveTypeRepository;
import com.mark2.hrms.org.entity.Branch;
import com.mark2.hrms.org.entity.HrCompanySettings;
import com.mark2.hrms.org.repository.BranchRepository;
import com.mark2.hrms.org.repository.HrCompanySettingsRepository;
import com.mark2.hrms.payroll.dto.response.PayrollRunResponse;
import com.mark2.hrms.payroll.dto.response.UnresolvedAttendanceIssue;
import com.mark2.hrms.payroll.entity.*;
import com.mark2.hrms.payroll.mapper.PayrollRunMapper;
import com.mark2.hrms.payroll.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PayrollCalculationService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    private final PayrollRunRepository payrollRunRepository;
    private final PayrollItemRepository payrollItemRepository;
    private final PayrollItemComponentRepository payrollItemComponentRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeSalaryRepository employeeSalaryRepository;
    private final SalaryStructureRepository salaryStructureRepository;
    private final SalaryStructureComponentRepository salaryStructureComponentRepository;
    private final SalaryComponentRepository salaryComponentRepository;
    private final AttendanceRecordRepository attendanceRecordRepository;
    private final LeaveApplicationRepository leaveApplicationRepository;
    private final LeaveTypeRepository leaveTypeRepository;
    private final OvertimeRecordRepository overtimeRecordRepository;
    private final SalaryAdvanceRepository salaryAdvanceRepository;
    private final EmployeeLoanRepository employeeLoanRepository;
    private final PayrollArrearRepository payrollArrearRepository;
    private final StatutoryRuleConfigRepository statutoryRuleConfigRepository;
    private final HrCompanySettingsRepository companySettingsRepository;
    private final BranchRepository branchRepository;
    private final PayrollRunMapper payrollRunMapper;
    private final ObjectMapper objectMapper;

    @Autowired(required = false)
    @Lazy
    private HrNotificationService hrNotificationService;

    @Autowired(required = false)
    private PayslipRepository payslipRepository;

    @Autowired(required = false)
    private CodeGeneratorService codeGeneratorService;

    @Autowired(required = false)
    private HrmsAuditLogWriter auditLogWriter;

    @Transactional
    public PayrollRunResponse calculateRun(UUID payrollRunId) {
        UUID companyId = CompanyContextHolder.requireCompanyId();
        PayrollRun run = payrollRunRepository.findByIdAndCompanyIdAndIsDeletedFalse(payrollRunId, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll run not found: " + payrollRunId));

        if (run.getStatus() != PayrollRunStatus.DRAFT && run.getStatus() != PayrollRunStatus.PROCESSING) {
            log.warn("Rejected payroll calculation for run in status {}: companyId={}, runId={}",
                    run.getStatus(), companyId, payrollRunId);
            throw new BusinessRuleException("Cannot calculate payroll run in status: " + run.getStatus());
        }

        if (run.getStatus() == PayrollRunStatus.PROCESSING) {
            run.setCalculationVersion((run.getCalculationVersion() != null ? run.getCalculationVersion() : 1) + 1);
        }
        run.setStatus(PayrollRunStatus.PROCESSING);

        LocalDate periodStart = run.getPeriodStart();
        LocalDate periodEnd = run.getPeriodEnd();

        BigDecimal defaultWorkingDays = companySettingsRepository.findByCompanyId(companyId)
                .map(HrCompanySettings::getWorkingDaysPerMonth)
                .map(BigDecimal::valueOf)
                .orElse(new BigDecimal("30.00"));

        List<Employee> activeEmployees = employeeRepository.findAllByCompanyIdAndIsDeletedFalse(companyId).stream()
                .filter(e -> isEligibleForPeriod(e, periodStart, periodEnd))
                .toList();

        Map<UUID, Branch> branchMap = new HashMap<>();
        List<EmployeeSalary> allSalaries = employeeSalaryRepository.findAllByCompanyIdAndIsDeletedFalse(companyId);
        List<AttendanceRecord> periodAttendance = attendanceRecordRepository
                .findAllByCompanyIdAndAttendanceDateBetweenAndIsDeletedFalse(companyId, periodStart, periodEnd);
        List<LeaveApplication> approvedLeaves = leaveApplicationRepository
                .findAllByCompanyIdAndStatusAndFromDateLessThanEqualAndToDateGreaterThanEqualAndIsDeletedFalse(
                        companyId, ApprovalStatus.APPROVED, periodEnd, periodStart);
        Map<UUID, Boolean> leaveTypePaidMap = new HashMap<>();
        List<OvertimeRecord> approvedOvertime = overtimeRecordRepository
                .findAllByCompanyIdAndStatusAndOvertimeDateBetweenAndIsDeletedFalse(
                        companyId, ApprovalStatus.APPROVED, periodStart, periodEnd);
        List<SalaryAdvance> approvedAdvances = salaryAdvanceRepository
                .findAllByCompanyIdAndStatusAndIsDeletedFalse(companyId, ApprovalStatus.APPROVED);
        List<EmployeeLoan> activeLoans = employeeLoanRepository
                .findAllByCompanyIdAndStatusAndIsDeletedFalse(companyId, "ACTIVE");
        List<PayrollArrear> periodArrears = payrollArrearRepository
                .findAllByCompanyIdAndArrearMonthAndArrearYear(companyId, run.getPayrollMonth(), run.getPayrollYear());
        List<StatutoryRuleConfig> activeRules = statutoryRuleConfigRepository
                .findAllByCompanyIdAndIsActiveTrueAndIsDeletedFalse(companyId).stream()
                .filter(r -> !r.getEffectiveFrom().isAfter(periodEnd)
                        && (r.getEffectiveTo() == null || !r.getEffectiveTo().isBefore(periodStart)))
                .toList();

        BigDecimal runTotalGross = BigDecimal.ZERO;
        BigDecimal runTotalEmployer = BigDecimal.ZERO;
        BigDecimal runTotalDeductions = BigDecimal.ZERO;
        BigDecimal runTotalNet = BigDecimal.ZERO;
        int processedCount = 0;
        Set<UUID> processedEmployeeIds = new HashSet<>();

        for (Employee emp : activeEmployees) {
            Optional<EmployeeSalary> salaryOpt = findApplicableSalary(allSalaries, emp.getId(), periodStart, periodEnd);
            if (salaryOpt.isEmpty()) {
                continue;
            }
            EmployeeSalary salary = salaryOpt.get();
            processedCount++;
            processedEmployeeIds.add(emp.getId());

            SalaryStructure structure = salary.getSalaryStructureId() != null
                    ? salaryStructureRepository.findByIdAndCompanyIdAndIsDeletedFalse(salary.getSalaryStructureId(), companyId).orElse(null)
                    : null;
            List<SalaryStructureComponent> structComponents = salary.getSalaryStructureId() != null
                    ? salaryStructureComponentRepository.findAllByCompanyIdAndSalaryStructureIdOrderBySortOrderAsc(
                            companyId, salary.getSalaryStructureId())
                    : List.of();

            List<ComputedComponent> computedComponents = computeStructureComponents(
                    companyId, salary.getCtcMonthly(), structComponents);

            BigDecimal baseGross = computedComponents.stream()
                    .filter(c -> c.type == SalaryComponentType.EARNING)
                    .map(c -> c.amount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);
            if (baseGross.compareTo(BigDecimal.ZERO) == 0 && salary.getCtcMonthly() != null) {
                baseGross = salary.getCtcMonthly().setScale(2, RoundingMode.HALF_UP);
                computedComponents = new ArrayList<>(computedComponents);
                computedComponents.add(new ComputedComponent(null, "BASIC", "Basic Salary",
                        SalaryComponentType.EARNING, baseGross));
            }
            // Pro-rate base salary components for mid-month joining or exit
            LocalDate activeStart = emp.getJoiningDate() != null && emp.getJoiningDate().isAfter(periodStart)
                    ? emp.getJoiningDate() : periodStart;
            LocalDate activeEnd = emp.getLastWorkingDate() != null && emp.getLastWorkingDate().isBefore(periodEnd)
                    ? emp.getLastWorkingDate() : periodEnd;
            if (activeStart.isAfter(periodStart) || activeEnd.isBefore(periodEnd)) {
                long totalPeriodDays = Math.max(1L, ChronoUnit.DAYS.between(periodStart, periodEnd) + 1L);
                long employedDays = Math.max(0L, ChronoUnit.DAYS.between(activeStart, activeEnd) + 1L);
                BigDecimal ratio = BigDecimal.valueOf(employedDays)
                        .divide(BigDecimal.valueOf(totalPeriodDays), 6, RoundingMode.HALF_UP);
                computedComponents = computedComponents.stream()
                        .map(c -> new ComputedComponent(c.componentId, c.code, c.name, c.type,
                                c.amount.multiply(ratio).setScale(2, RoundingMode.HALF_UP)))
                        .toList();
                baseGross = computedComponents.stream()
                        .filter(c -> c.type == SalaryComponentType.EARNING)
                        .map(c -> c.amount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2, RoundingMode.HALF_UP);
            }
            BigDecimal basicAmount = resolveBasicAmount(computedComponents, baseGross);

            // Attendance & Leave aggregation
            AttendanceSummary attSummary = summarizeAttendance(
                    emp.getId(), periodAttendance, approvedLeaves, leaveTypePaidMap, periodStart, periodEnd, defaultWorkingDays);

            // Overtime pay
            BigDecimal otPay = computeOvertimePay(
                    emp.getId(), approvedOvertime, attSummary.overtimeHours, basicAmount, defaultWorkingDays, structure);
            BigDecimal otHoursTotal = attSummary.overtimeHours.max(
                    approvedOvertime.stream()
                            .filter(o -> o.getEmployeeId().equals(emp.getId()))
                            .map(OvertimeRecord::getHours)
                            .reduce(BigDecimal.ZERO, BigDecimal::add));

            // Arrears
            BigDecimal arrearsPay = periodArrears.stream()
                    .filter(a -> a.getEmployeeId().equals(emp.getId()) && !"PAID".equalsIgnoreCase(a.getStatus()))
                    .map(PayrollArrear::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal grossEarnings = baseGross.add(otPay).add(arrearsPay).setScale(2, RoundingMode.HALF_UP);

            // LWP deduction
            BigDecimal lwpDeduction = BigDecimal.ZERO;
            if (attSummary.lwpDays.compareTo(BigDecimal.ZERO) > 0 && defaultWorkingDays.compareTo(BigDecimal.ZERO) > 0) {
                lwpDeduction = baseGross.multiply(attSummary.lwpDays)
                        .divide(defaultWorkingDays, 2, RoundingMode.HALF_UP);
            }

            // State resolution for PT / LWF
            String stateCode = resolveEmployeeState(companyId, emp, branchMap);

            // Statutory calculations
            StatutoryResult stat = computeStatutory(
                    salary, basicAmount, grossEarnings, stateCode, activeRules);

            // Salary Advance recovery
            BigDecimal advanceDeduction = approvedAdvances.stream()
                    .filter(a -> a.getEmployeeId().equals(emp.getId()))
                    .filter(a -> isAdvanceDue(a, run.getPayrollMonth(), run.getPayrollYear()))
                    .map(a -> a.getAmount().subtract(a.getRecoveredAmount() != null ? a.getRecoveredAmount() : BigDecimal.ZERO))
                    .filter(rem -> rem.compareTo(BigDecimal.ZERO) > 0)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            // Employee Loan EMI recovery
            BigDecimal loanDeduction = activeLoans.stream()
                    .filter(l -> l.getEmployeeId().equals(emp.getId()))
                    .filter(l -> isLoanDue(l, run.getPayrollMonth(), run.getPayrollYear()))
                    .map(l -> l.getEmiAmount().min(l.getOutstandingAmount()))
                    .filter(emi -> emi.compareTo(BigDecimal.ZERO) > 0)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal structureDeductions = computedComponents.stream()
                    .filter(c -> c.type == SalaryComponentType.DEDUCTION)
                    .map(c -> c.amount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal totalDeductions = stat.pfEmployee
                    .add(stat.esiEmployee)
                    .add(stat.pt)
                    .add(stat.tds)
                    .add(stat.lwfEmployee)
                    .add(lwpDeduction)
                    .add(advanceDeduction)
                    .add(loanDeduction)
                    .add(structureDeductions)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal netPay = grossEarnings.subtract(totalDeductions).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

            PayrollItem item = payrollItemRepository
                    .findByCompanyIdAndPayrollRunIdAndEmployeeIdAndIsDeletedFalse(companyId, run.getId(), emp.getId())
                    .orElseGet(() -> PayrollItem.builder()
                            .payrollRunId(run.getId())
                            .employeeId(emp.getId())
                            .build());
            item.setCompanyId(companyId);
            item.setSalaryRevisionId(salary.getId());
            item.setCalculationVersion(run.getCalculationVersion());
            item.setWorkingDays(defaultWorkingDays.setScale(2, RoundingMode.HALF_UP));
            item.setPresentDays(attSummary.presentDays);
            item.setAbsentDays(attSummary.absentDays);
            item.setPaidLeaveDays(attSummary.paidLeaveDays);
            item.setLwpDays(attSummary.lwpDays);
            item.setOvertimeHours(otHoursTotal.setScale(2, RoundingMode.HALF_UP));
            item.setArrearsPay(arrearsPay);
            item.setGrossEarnings(grossEarnings);
            item.setPfDeduction(stat.pfEmployee);
            item.setEmployerPfContribution(stat.pfEmployer);
            item.setEsiDeduction(stat.esiEmployee);
            item.setEmployerEsiContribution(stat.esiEmployer);
            item.setPtDeduction(stat.pt);
            item.setTdsDeduction(stat.tds);
            item.setLwfEmployeeDeduction(stat.lwfEmployee);
            item.setLwfEmployerContribution(stat.lwfEmployer);
            item.setGratuityAccrual(stat.gratuityAccrual);
            item.setLwpDeduction(lwpDeduction);
            item.setAdvanceDeduction(advanceDeduction);
            item.setLoanDeduction(loanDeduction);
            item.setOtherDeductions(structureDeductions);
            item.setTotalDeductions(totalDeductions);
            item.setNetPay(netPay);
            item.setCalculatedAt(OffsetDateTime.now());

            populateSnapshotsAndHashes(item, salary, computedComponents, stat, otPay);

            PayrollItem savedItem = payrollItemRepository.save(item);

            // Idempotent child component replacement
            payrollItemComponentRepository.deleteAllByCompanyIdAndPayrollItemId(companyId, savedItem.getId());
            for (ComputedComponent cc : computedComponents) {
                payrollItemComponentRepository.save(PayrollItemComponent.builder()
                        .companyId(companyId)
                        .payrollItemId(savedItem.getId())
                        .salaryComponentId(cc.componentId)
                        .componentCode(cc.code)
                        .componentName(cc.name)
                        .componentType(cc.type)
                        .amount(cc.amount)
                        .build());
            }
            if (otPay.compareTo(BigDecimal.ZERO) > 0) {
                payrollItemComponentRepository.save(PayrollItemComponent.builder()
                        .companyId(companyId)
                        .payrollItemId(savedItem.getId())
                        .componentCode("OVERTIME")
                        .componentName("Overtime Pay")
                        .componentType(SalaryComponentType.EARNING)
                        .amount(otPay)
                        .build());
            }

            runTotalGross = runTotalGross.add(grossEarnings);
            runTotalEmployer = runTotalEmployer.add(stat.pfEmployer).add(stat.esiEmployer).add(stat.lwfEmployer).add(stat.gratuityAccrual);
            runTotalDeductions = runTotalDeductions.add(totalDeductions);
            runTotalNet = runTotalNet.add(netPay);
        }

        // Soft-delete stale payroll items for employees no longer eligible on recalculation
        List<PayrollItem> existingRunItems = payrollItemRepository
                .findAllByCompanyIdAndPayrollRunIdAndIsDeletedFalse(companyId, run.getId());
        for (PayrollItem existingItem : existingRunItems) {
            if (!processedEmployeeIds.contains(existingItem.getEmployeeId()) && existingItem.getFinalizedAt() == null) {
                existingItem.setIsDeleted(true);
                payrollItemRepository.save(existingItem);
            }
        }

        run.setTotalEmployees(processedCount);
        run.setTotalGross(runTotalGross.setScale(2, RoundingMode.HALF_UP));
        run.setTotalEmployerContributions(runTotalEmployer.setScale(2, RoundingMode.HALF_UP));
        run.setTotalDeductions(runTotalDeductions.setScale(2, RoundingMode.HALF_UP));
        run.setTotalNet(runTotalNet.setScale(2, RoundingMode.HALF_UP));
        run.setProcessedBy(CurrentUserContext.getUserId());
        run.setProcessedAt(OffsetDateTime.now());

        PayrollRun savedRun = payrollRunRepository.save(run);
        log.info("Calculated payroll run: companyId={}, runId={}, employees={}, totalGross={}, totalNet={}",
                companyId, savedRun.getId(), processedCount, savedRun.getTotalGross(), savedRun.getTotalNet());
        PayrollRunResponse response = payrollRunMapper.toResponse(savedRun);
        Map<UUID, Employee> empMap = activeEmployees.stream()
                .collect(Collectors.toMap(Employee::getId, e -> e, (a, b) -> a));
        List<UnresolvedAttendanceIssue> unresolvedIssues = collectUnresolvedAttendanceIssues(
                periodAttendance, processedEmployeeIds, empMap, OffsetDateTime.now());
        response.setProvisional(!unresolvedIssues.isEmpty());
        response.setUnresolvedAttendanceCount(unresolvedIssues.size());
        response.setUnresolvedAttendance(unresolvedIssues);
        if (auditLogWriter != null) {
            auditLogWriter.record(companyId, CurrentUserContext.getUserId(), "PAYROLL",
                    "payroll_runs", savedRun.getId(), "CALCULATE", null, objectMapper.valueToTree(response), null);
        }
        if (hrNotificationService != null) {
            hrNotificationService.enqueuePayrollCalculated(savedRun, processedCount);
        }
        return response;
    }

    @Transactional(readOnly = true)
    public PayrollRunResponse previewRun(UUID payrollRunId) {
        UUID companyId = CompanyContextHolder.requireCompanyId();
        PayrollRun run = payrollRunRepository.findByIdAndCompanyIdAndIsDeletedFalse(payrollRunId, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll run not found: " + payrollRunId));
        PayrollRunResponse response = payrollRunMapper.toResponse(run);
        List<UnresolvedAttendanceIssue> unresolvedIssues = findUnresolvedAttendanceForRun(companyId, run, null);
        response.setProvisional(!unresolvedIssues.isEmpty());
        response.setUnresolvedAttendanceCount(unresolvedIssues.size());
        response.setUnresolvedAttendance(unresolvedIssues);
        return response;
    }

    @Transactional
    public PayrollRunResponse finalizeRun(UUID payrollRunId) {
        UUID companyId = CompanyContextHolder.requireCompanyId();
        PayrollRun run = payrollRunRepository.findByIdAndCompanyIdAndIsDeletedFalse(payrollRunId, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll run not found: " + payrollRunId));
        if (run.getStatus() == PayrollRunStatus.PAID || run.getStatus() == PayrollRunStatus.CANCELLED) {
            throw new BusinessRuleException("Cannot finalize payroll run in status: " + run.getStatus());
        }
        OffsetDateTime now = OffsetDateTime.now();
        finalizeItemsForApprovedRun(companyId, run.getId(), now);
        if (run.getStatus() != PayrollRunStatus.APPROVED) {
            run.setStatus(PayrollRunStatus.APPROVED);
            run.setApprovedBy(CurrentUserContext.getUserId());
            run.setApprovedAt(now);
        }
        PayrollRun saved = payrollRunRepository.save(run);
        log.info("Finalized payroll run: companyId={}, runId={}, status={}", companyId, saved.getId(), saved.getStatus());
        PayrollRunResponse response = payrollRunMapper.toResponse(saved);
        response.setProvisional(false);
        response.setUnresolvedAttendanceCount(0);
        response.setUnresolvedAttendance(List.of());
        if (auditLogWriter != null) {
            auditLogWriter.record(companyId, CurrentUserContext.getUserId(), "PAYROLL",
                    "payroll_runs", saved.getId(), "FINALIZE", null, objectMapper.valueToTree(response), null);
        }
        if (hrNotificationService != null) {
            int count = saved.getTotalEmployees() != null ? saved.getTotalEmployees() : 0;
            hrNotificationService.enqueuePayrollFinalized(saved, count);
        }
        return response;
    }

    @Transactional
    public void finalizeItemsForApprovedRun(UUID companyId, UUID payrollRunId, OffsetDateTime finalizedAt) {
        OffsetDateTime effectiveTime = finalizedAt != null ? finalizedAt : OffsetDateTime.now();
        PayrollRun run = payrollRunRepository.findByIdAndCompanyIdAndIsDeletedFalse(payrollRunId, companyId).orElse(null);
        List<PayrollItem> items = payrollItemRepository.findAllByCompanyIdAndPayrollRunIdAndIsDeletedFalse(companyId, payrollRunId);
        if (run != null) {
            List<UnresolvedAttendanceIssue> unresolvedIssues = findUnresolvedAttendanceForRun(companyId, run, items);
            if (!unresolvedIssues.isEmpty()) {
                throw new UnresolvedAttendanceException(unresolvedIssues);
            }
        }
        for (PayrollItem item : items) {
            if (item.getFinalizedAt() == null) {
                if (item.getSalarySnapshotJson() == null || item.getSalarySnapshotHash() == null
                        || item.getStatutorySnapshotJson() == null || item.getStatutorySnapshotHash() == null) {
                    ensureCanonicalSnapshots(companyId, item);
                }
                item.setFinalizedAt(effectiveTime);
                payrollItemRepository.save(item);
            }
            ensurePayslipForItem(companyId, run, item, effectiveTime);
        }
    }

    private void ensurePayslipForItem(UUID companyId, PayrollRun run, PayrollItem item, OffsetDateTime generatedAt) {
        if (payslipRepository == null || item.getId() == null) {
            return;
        }
        if (payslipRepository.findByCompanyIdAndPayrollItemId(companyId, item.getId()).isPresent()) {
            return;
        }
        int year = run != null && run.getPayrollYear() != null ? run.getPayrollYear() : generatedAt.getYear();
        int month = run != null && run.getPayrollMonth() != null ? run.getPayrollMonth() : generatedAt.getMonthValue();
        String payslipNumber = codeGeneratorService != null
                ? codeGeneratorService.allocateNextCode(companyId, CodeEntityType.PAYSLIP, null)
                : String.format("PS-%d%02d-%s", year, month, item.getId().toString().substring(0, 8).toUpperCase(Locale.ROOT));
        Payslip payslip = Payslip.builder()
                .payrollItemId(item.getId())
                .employeeId(item.getEmployeeId())
                .payslipNumber(payslipNumber)
                .payrollMonth(month)
                .payrollYear(year)
                .generatedAt(generatedAt)
                .build();
        payslip.setCompanyId(companyId);
        payslipRepository.save(payslip);
    }

    private void ensureCanonicalSnapshots(UUID companyId, PayrollItem item) {
        List<PayrollItemComponent> comps = payrollItemComponentRepository
                .findAllByCompanyIdAndPayrollItemId(companyId, item.getId());
        Map<String, Object> salaryMap = new TreeMap<>();
        salaryMap.put("employeeId", item.getEmployeeId().toString());
        salaryMap.put("grossEarnings", item.getGrossEarnings());
        salaryMap.put("arrearsPay", item.getArrearsPay());
        salaryMap.put("workingDays", item.getWorkingDays());
        salaryMap.put("presentDays", item.getPresentDays());
        salaryMap.put("lwpDays", item.getLwpDays());
        salaryMap.put("components", comps.stream().map(c -> {
            Map<String, Object> m = new TreeMap<>();
            m.put("code", c.getComponentCode());
            m.put("type", c.getComponentType().name());
            m.put("amount", c.getAmount());
            return m;
        }).toList());

        Map<String, Object> statMap = new TreeMap<>();
        statMap.put("pfEmployee", item.getPfDeduction());
        statMap.put("pfEmployer", item.getEmployerPfContribution());
        statMap.put("esiEmployee", item.getEsiDeduction());
        statMap.put("esiEmployer", item.getEmployerEsiContribution());
        statMap.put("pt", item.getPtDeduction());
        statMap.put("tds", item.getTdsDeduction());
        statMap.put("lwfEmployee", item.getLwfEmployeeDeduction());
        statMap.put("lwfEmployer", item.getLwfEmployerContribution());
        statMap.put("gratuityAccrual", item.getGratuityAccrual());

        String salaryCanonical = toCanonicalJson(salaryMap);
        String statCanonical = toCanonicalJson(statMap);
        item.setSalarySnapshotJson(objectMapper.readTree(salaryCanonical));
        item.setStatutorySnapshotJson(objectMapper.readTree(statCanonical));
        item.setSalarySnapshotHash(sha256Hex(salaryCanonical));
        item.setStatutorySnapshotHash(sha256Hex(statCanonical));
    }

    private void populateSnapshotsAndHashes(PayrollItem item, EmployeeSalary salary,
                                            List<ComputedComponent> components, StatutoryResult stat,
                                            BigDecimal overtimePay) {
        Map<String, Object> inputs = new TreeMap<>();
        inputs.put("employeeId", item.getEmployeeId().toString());
        inputs.put("salaryId", salary.getId().toString());
        inputs.put("ctcMonthly", salary.getCtcMonthly());
        inputs.put("workingDays", item.getWorkingDays());
        inputs.put("presentDays", item.getPresentDays());
        inputs.put("paidLeaveDays", item.getPaidLeaveDays());
        inputs.put("lwpDays", item.getLwpDays());
        inputs.put("overtimeHours", item.getOvertimeHours());
        inputs.put("overtimePay", overtimePay);
        inputs.put("arrearsPay", item.getArrearsPay());
        item.setCalculationInputsJson(objectMapper.readTree(toCanonicalJson(inputs)));

        Map<String, Object> salaryMap = new TreeMap<>();
        salaryMap.put("ctcMonthly", salary.getCtcMonthly());
        salaryMap.put("employeeId", item.getEmployeeId().toString());
        salaryMap.put("grossEarnings", item.getGrossEarnings());
        salaryMap.put("netPay", item.getNetPay());
        salaryMap.put("salaryRevisionId", salary.getId().toString());
        salaryMap.put("components", components.stream().map(c -> {
            Map<String, Object> m = new TreeMap<>();
            m.put("amount", c.amount);
            m.put("code", c.code);
            m.put("name", c.name);
            m.put("type", c.type.name());
            return m;
        }).toList());

        Map<String, Object> statMap = new TreeMap<>();
        statMap.put("esiApplicable", Boolean.TRUE.equals(salary.getEsiApplicable()));
        statMap.put("esiEmployee", stat.esiEmployee);
        statMap.put("esiEmployer", stat.esiEmployer);
        statMap.put("gratuityAccrual", stat.gratuityAccrual);
        statMap.put("lwfApplicable", Boolean.TRUE.equals(salary.getLwfApplicable()));
        statMap.put("lwfEmployee", stat.lwfEmployee);
        statMap.put("lwfEmployer", stat.lwfEmployer);
        statMap.put("pfApplicable", Boolean.TRUE.equals(salary.getPfApplicable()));
        statMap.put("pfEmployee", stat.pfEmployee);
        statMap.put("pfEmployer", stat.pfEmployer);
        statMap.put("pt", stat.pt);
        statMap.put("ptApplicable", Boolean.TRUE.equals(salary.getPtApplicable()));
        statMap.put("tds", stat.tds);
        statMap.put("tdsRegime", salary.getTdsRegime());

        String salaryCanonical = toCanonicalJson(salaryMap);
        String statCanonical = toCanonicalJson(statMap);
        item.setSalarySnapshotJson(objectMapper.readTree(salaryCanonical));
        item.setStatutorySnapshotJson(objectMapper.readTree(statCanonical));
        item.setSalarySnapshotHash(sha256Hex(salaryCanonical));
        item.setStatutorySnapshotHash(sha256Hex(statCanonical));
    }

    private String toCanonicalJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to serialize canonical payroll snapshot", e);
        }
    }

    public static String sha256Hex(String input) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute SHA-256 hash", e);
        }
    }

    private boolean isEligibleForPeriod(Employee emp, LocalDate periodStart, LocalDate periodEnd) {
        if (emp.getJoiningDate() != null && emp.getJoiningDate().isAfter(periodEnd)) {
            return false;
        }
        if (emp.getStatus() == EmployeeStatus.INACTIVE || emp.getStatus() == EmployeeStatus.TERMINATED
                || emp.getStatus() == EmployeeStatus.RESIGNED) {
            return emp.getLastWorkingDate() != null && !emp.getLastWorkingDate().isBefore(periodStart);
        }
        return true;
    }

    private Optional<EmployeeSalary> findApplicableSalary(List<EmployeeSalary> all, UUID employeeId,
                                                        LocalDate periodStart, LocalDate periodEnd) {
        return all.stream()
                .filter(s -> s.getEmployeeId().equals(employeeId))
                .filter(s -> !s.getEffectiveFrom().isAfter(periodEnd))
                .filter(s -> s.getEffectiveTo() == null || !s.getEffectiveTo().isBefore(periodStart))
                .max(Comparator.comparing((EmployeeSalary s) -> Boolean.TRUE.equals(s.getIsCurrent()))
                        .thenComparing(EmployeeSalary::getEffectiveFrom));
    }

    private List<ComputedComponent> computeStructureComponents(UUID companyId, BigDecimal ctcMonthly,
                                                               List<SalaryStructureComponent> structComps) {
        List<ComputedComponent> result = new ArrayList<>();
        BigDecimal basicAmount = BigDecimal.ZERO;

        for (SalaryStructureComponent ssc : structComps) {
            SalaryComponent sc = salaryComponentRepository.findByIdAndCompanyIdAndIsDeletedFalse(ssc.getSalaryComponentId(), companyId)
                    .orElse(null);
            if (sc == null || !Boolean.TRUE.equals(sc.getIsActive())) continue;

            String mode = ssc.getCalculationMode() != null ? ssc.getCalculationMode().toUpperCase(Locale.ROOT) : "FIXED";
            BigDecimal amount;
            if (mode.contains("CTC")) {
                amount = ctcMonthly.multiply(ssc.getPercentage()).divide(HUNDRED, 2, RoundingMode.HALF_UP);
            } else if (mode.contains("BASIC")) {
                amount = basicAmount.multiply(ssc.getPercentage()).divide(HUNDRED, 2, RoundingMode.HALF_UP);
            } else {
                amount = ssc.getFixedAmount() != null ? ssc.getFixedAmount().setScale(2, RoundingMode.HALF_UP) : ZERO;
            }
            if ("BASIC".equalsIgnoreCase(sc.getCode())) {
                basicAmount = amount;
            }
            result.add(new ComputedComponent(sc.getId(), sc.getCode(), sc.getName(), sc.getComponentType(), amount));
        }
        return result;
    }

    private BigDecimal resolveBasicAmount(List<ComputedComponent> components, BigDecimal fallbackGross) {
        return components.stream()
                .filter(c -> "BASIC".equalsIgnoreCase(c.code))
                .map(c -> c.amount)
                .findFirst()
                .orElse(fallbackGross.multiply(new BigDecimal("0.40")).setScale(2, RoundingMode.HALF_UP));
    }

    private AttendanceSummary summarizeAttendance(UUID employeeId,
                                                List<AttendanceRecord> records,
                                                List<LeaveApplication> leaves,
                                                Map<UUID, Boolean> leaveTypePaidMap,
                                                LocalDate periodStart,
                                                LocalDate periodEnd,
                                                BigDecimal defaultWorkingDays) {
        BigDecimal present = BigDecimal.ZERO;
        BigDecimal absent = BigDecimal.ZERO;
        BigDecimal otHours = BigDecimal.ZERO;

        OffsetDateTime now = OffsetDateTime.now();
        for (AttendanceRecord r : records) {
            if (!r.getEmployeeId().equals(employeeId)) continue;
            if (isUnresolvedMissingPunch(r, now)) {
                // Do not count unresolved missing-punch days as full payable days or auto-deduct them as absent/half-day
                continue;
            }
            if (r.getOvertimeHours() != null) {
                otHours = otHours.add(r.getOvertimeHours());
            }
            AttendanceStatus st = r.getStatus();
            if (st == AttendanceStatus.PRESENT || st == AttendanceStatus.LATE || st == AttendanceStatus.WORK_FROM_HOME) {
                present = present.add(BigDecimal.ONE);
            } else if (st == AttendanceStatus.HALF_DAY) {
                present = present.add(new BigDecimal("0.50"));
            } else if (st == AttendanceStatus.ABSENT) {
                absent = absent.add(BigDecimal.ONE);
            }
        }

        BigDecimal paidLeave = BigDecimal.ZERO;
        BigDecimal unpaidLeave = BigDecimal.ZERO;
        for (LeaveApplication la : leaves) {
            if (!la.getEmployeeId().equals(employeeId)) continue;
            LocalDate overlapStart = la.getFromDate().isAfter(periodStart) ? la.getFromDate() : periodStart;
            LocalDate overlapEnd = la.getToDate().isBefore(periodEnd) ? la.getToDate() : periodEnd;
            if (overlapEnd.isBefore(overlapStart)) continue;

            BigDecimal overlapDays;
            if (Boolean.TRUE.equals(la.getIsHalfDay())) {
                overlapDays = new BigDecimal("0.50");
            } else {
                long days = overlapEnd.toEpochDay() - overlapStart.toEpochDay() + 1;
                overlapDays = BigDecimal.valueOf(days).min(la.getTotalDays() != null ? la.getTotalDays() : BigDecimal.valueOf(days));
            }

            boolean isPaid = leaveTypePaidMap.computeIfAbsent(la.getLeaveTypeId(), id ->
                    leaveTypeRepository.findByIdAndCompanyIdAndIsDeletedFalse(id, la.getCompanyId())
                            .map(LeaveType::getIsPaid)
                            .orElse(true));
            if (isPaid) {
                paidLeave = paidLeave.add(overlapDays);
            } else {
                unpaidLeave = unpaidLeave.add(overlapDays);
            }
        }

        BigDecimal lwpDays = absent.add(unpaidLeave).min(defaultWorkingDays).setScale(2, RoundingMode.HALF_UP);
        return new AttendanceSummary(
                present.setScale(2, RoundingMode.HALF_UP),
                absent.setScale(2, RoundingMode.HALF_UP),
                paidLeave.setScale(2, RoundingMode.HALF_UP),
                lwpDays,
                otHours.setScale(2, RoundingMode.HALF_UP));
    }

    private BigDecimal computeOvertimePay(UUID employeeId, List<OvertimeRecord> approvedOt,
                                          BigDecimal attendanceOtHours, BigDecimal basicAmount,
                                          BigDecimal workingDays, SalaryStructure structure) {
        BigDecimal explicitAmount = approvedOt.stream()
                .filter(o -> o.getEmployeeId().equals(employeeId))
                .map(OvertimeRecord::getAmount)
                .filter(a -> a != null && a.compareTo(BigDecimal.ZERO) > 0)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (explicitAmount.compareTo(BigDecimal.ZERO) > 0) {
            return explicitAmount.setScale(2, RoundingMode.HALF_UP);
        }
        if (attendanceOtHours.compareTo(BigDecimal.ZERO) <= 0 || workingDays.compareTo(BigDecimal.ZERO) <= 0) {
            return ZERO;
        }
        BigDecimal multiplier = structure != null && structure.getOvertimeMultiplier() != null
                ? structure.getOvertimeMultiplier()
                : new BigDecimal("1.50");
        BigDecimal hourlyBasic = basicAmount.divide(workingDays.multiply(new BigDecimal("8")), 4, RoundingMode.HALF_UP);
        return hourlyBasic.multiply(attendanceOtHours).multiply(multiplier).setScale(2, RoundingMode.HALF_UP);
    }

    private String resolveEmployeeState(UUID companyId, Employee emp, Map<UUID, Branch> branchMap) {
        if (emp.getBranchId() == null) return null;
        Branch b = branchMap.computeIfAbsent(emp.getBranchId(),
                id -> branchRepository.findByIdAndCompanyIdAndIsDeletedFalse(id, companyId).orElse(null));
        return b != null ? b.getState() : null;
    }

    private StatutoryResult computeStatutory(EmployeeSalary salary, BigDecimal basicAmount, BigDecimal grossEarnings,
                                             String stateCode, List<StatutoryRuleConfig> rules) {
        BigDecimal pfEmp = ZERO;
        BigDecimal pfEr = ZERO;
        BigDecimal esiEmp = ZERO;
        BigDecimal esiEr = ZERO;
        BigDecimal pt = ZERO;
        BigDecimal tds = salary.getTdsMonthlyOverride() != null && salary.getTdsMonthlyOverride().compareTo(BigDecimal.ZERO) > 0
                ? salary.getTdsMonthlyOverride().setScale(2, RoundingMode.HALF_UP)
                : ZERO;
        BigDecimal lwfEmp = ZERO;
        BigDecimal lwfEr = ZERO;
        BigDecimal gratuity = ZERO;

        if (Boolean.TRUE.equals(salary.getPfApplicable())) {
            StatutoryRuleConfig rule = findRule(rules, StatutoryRuleType.PF, stateCode);
            if (rule != null) {
                JsonNode cfg = rule.getRuleConfigJson();
                BigDecimal ceiling = decimalOr(cfg, "wageCeiling", new BigDecimal("15000"));
                BigDecimal empRate = decimalOr(cfg, "employeeRate", new BigDecimal("12"));
                BigDecimal erRate = decimalOr(cfg, "employerRate", new BigDecimal("12"));
                BigDecimal pfWage = ceiling.compareTo(BigDecimal.ZERO) > 0 ? basicAmount.min(ceiling) : basicAmount;
                pfEmp = pfWage.multiply(empRate).divide(HUNDRED, 2, RoundingMode.HALF_UP);
                pfEr = pfWage.multiply(erRate).divide(HUNDRED, 2, RoundingMode.HALF_UP);
            }
        }

        if (Boolean.TRUE.equals(salary.getEsiApplicable())) {
            StatutoryRuleConfig rule = findRule(rules, StatutoryRuleType.ESI, stateCode);
            if (rule != null) {
                JsonNode cfg = rule.getRuleConfigJson();
                BigDecimal grossCeiling = decimalOr(cfg, "grossCeiling", new BigDecimal("21000"));
                if (grossCeiling.compareTo(BigDecimal.ZERO) <= 0 || grossEarnings.compareTo(grossCeiling) <= 0) {
                    BigDecimal empRate = decimalOr(cfg, "employeeRate", new BigDecimal("0.75"));
                    BigDecimal erRate = decimalOr(cfg, "employerRate", new BigDecimal("3.25"));
                    esiEmp = grossEarnings.multiply(empRate).divide(HUNDRED, 2, RoundingMode.HALF_UP);
                    esiEr = grossEarnings.multiply(erRate).divide(HUNDRED, 2, RoundingMode.HALF_UP);
                }
            }
        }

        if (Boolean.TRUE.equals(salary.getPtApplicable())) {
            StatutoryRuleConfig rule = findRule(rules, StatutoryRuleType.PROFESSIONAL_TAX, stateCode);
            if (rule != null) {
                JsonNode cfg = rule.getRuleConfigJson();
                pt = evaluateSlabOrFlat(cfg, grossEarnings, "monthlyAmount");
            }
        }

        if (tds.compareTo(BigDecimal.ZERO) == 0) {
            StatutoryRuleConfig rule = findRule(rules, StatutoryRuleType.TDS, stateCode);
            if (rule != null) {
                JsonNode cfg = rule.getRuleConfigJson();
                if (cfg.has("rate")) {
                    BigDecimal rate = decimalOr(cfg, "rate", BigDecimal.ZERO);
                    tds = grossEarnings.multiply(rate).divide(HUNDRED, 2, RoundingMode.HALF_UP);
                } else {
                    tds = evaluateSlabOrFlat(cfg, grossEarnings, "monthlyAmount");
                }
            }
        }

        if (Boolean.TRUE.equals(salary.getLwfApplicable())) {
            StatutoryRuleConfig rule = findRule(rules, StatutoryRuleType.LWF, stateCode);
            if (rule != null) {
                JsonNode cfg = rule.getRuleConfigJson();
                lwfEmp = decimalOr(cfg, "employeeAmount", BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
                lwfEr = decimalOr(cfg, "employerAmount", BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            }
        }

        StatutoryRuleConfig gratRule = findRule(rules, StatutoryRuleType.GRATUITY, stateCode);
        if (gratRule != null) {
            BigDecimal rate = decimalOr(gratRule.getRuleConfigJson(), "rate", new BigDecimal("4.81"));
            gratuity = basicAmount.multiply(rate).divide(HUNDRED, 2, RoundingMode.HALF_UP);
        }

        return new StatutoryResult(pfEmp, pfEr, esiEmp, esiEr, pt, tds, lwfEmp, lwfEr, gratuity);
    }

    private StatutoryRuleConfig findRule(List<StatutoryRuleConfig> rules, StatutoryRuleType type, String stateCode) {
        if (stateCode != null && !stateCode.isBlank()) {
            Optional<StatutoryRuleConfig> stateMatch = rules.stream()
                    .filter(r -> r.getRuleType() == type && stateCode.equalsIgnoreCase(r.getStateCode()))
                    .max(Comparator.comparing(StatutoryRuleConfig::getEffectiveFrom));
            if (stateMatch.isPresent()) return stateMatch.get();
        }
        return rules.stream()
                .filter(r -> r.getRuleType() == type && (r.getStateCode() == null || r.getStateCode().isBlank() || "ALL".equalsIgnoreCase(r.getStateCode())))
                .max(Comparator.comparing(StatutoryRuleConfig::getEffectiveFrom))
                .orElse(null);
    }

    private BigDecimal decimalOr(JsonNode node, String field, BigDecimal fallback) {
        if (node == null || !node.has(field) || node.get(field).isNull()) return fallback;
        return new BigDecimal(node.get(field).asText());
    }

    private BigDecimal evaluateSlabOrFlat(JsonNode cfg, BigDecimal gross, String flatKey) {
        if (cfg == null) return ZERO;
        if (cfg.has("slabs") && cfg.get("slabs").isArray()) {
            for (JsonNode slab : cfg.get("slabs")) {
                BigDecimal min = decimalOr(slab, "minGross", BigDecimal.ZERO);
                BigDecimal max = slab.has("maxGross") && !slab.get("maxGross").isNull()
                        ? new BigDecimal(slab.get("maxGross").asText())
                        : null;
                if (gross.compareTo(min) >= 0 && (max == null || gross.compareTo(max) <= 0)) {
                    return decimalOr(slab, "tax", ZERO).setScale(2, RoundingMode.HALF_UP);
                }
            }
            return ZERO;
        }
        return decimalOr(cfg, flatKey, ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    private boolean isAdvanceDue(SalaryAdvance adv, int month, int year) {
        BigDecimal remaining = adv.getAmount().subtract(adv.getRecoveredAmount() != null ? adv.getRecoveredAmount() : BigDecimal.ZERO);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) return false;
        if (adv.getDeductionYear() != null && adv.getDeductionMonth() != null) {
            return adv.getDeductionYear() < year || (adv.getDeductionYear() == year && adv.getDeductionMonth() <= month);
        }
        return true;
    }

    private boolean isLoanDue(EmployeeLoan loan, int month, int year) {
        if (loan.getOutstandingAmount() == null || loan.getOutstandingAmount().compareTo(BigDecimal.ZERO) <= 0) return false;
        return loan.getStartYear() < year || (loan.getStartYear() == year && loan.getStartMonth() <= month);
    }

    private List<UnresolvedAttendanceIssue> findUnresolvedAttendanceForRun(UUID companyId,
                                                                           PayrollRun run,
                                                                           List<PayrollItem> existingItems) {
        LocalDate periodStart = run.getPeriodStart();
        LocalDate periodEnd = run.getPeriodEnd();
        if (periodStart == null || periodEnd == null) {
            return List.of();
        }
        List<Employee> companyEmployees = employeeRepository.findAllByCompanyIdAndIsDeletedFalse(companyId);
        Map<UUID, Employee> empMap = companyEmployees.stream()
                .collect(Collectors.toMap(Employee::getId, e -> e, (a, b) -> a));

        Set<UUID> targetEmployeeIds;
        if (existingItems != null && !existingItems.isEmpty()) {
            targetEmployeeIds = existingItems.stream()
                    .map(PayrollItem::getEmployeeId)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
        } else {
            targetEmployeeIds = companyEmployees.stream()
                    .filter(e -> isEligibleForPeriod(e, periodStart, periodEnd))
                    .map(Employee::getId)
                    .collect(Collectors.toSet());
        }
        if (targetEmployeeIds.isEmpty()) {
            return List.of();
        }
        List<AttendanceRecord> periodAttendance = attendanceRecordRepository
                .findAllByCompanyIdAndAttendanceDateBetweenAndIsDeletedFalse(companyId, periodStart, periodEnd);
        return collectUnresolvedAttendanceIssues(periodAttendance, targetEmployeeIds, empMap, OffsetDateTime.now());
    }

    private List<UnresolvedAttendanceIssue> collectUnresolvedAttendanceIssues(List<AttendanceRecord> periodAttendance,
                                                                              Set<UUID> employeeIds,
                                                                              Map<UUID, Employee> empMap,
                                                                              OffsetDateTime now) {
        if (periodAttendance == null || periodAttendance.isEmpty() || employeeIds == null || employeeIds.isEmpty()) {
            return List.of();
        }
        return periodAttendance.stream()
                .filter(r -> r.getEmployeeId() != null && employeeIds.contains(r.getEmployeeId()))
                .filter(r -> isUnresolvedMissingPunch(r, now))
                .sorted(Comparator.comparing(AttendanceRecord::getAttendanceDate)
                        .thenComparing(r -> String.valueOf(r.getEmployeeId())))
                .map(r -> {
                    Employee emp = empMap.get(r.getEmployeeId());
                    String empName = emp != null
                            ? (emp.getFirstName() + (emp.getLastName() != null ? " " + emp.getLastName() : "")).trim()
                            : null;
                    String missingType = resolveMissingType(r);
                    return UnresolvedAttendanceIssue.builder()
                            .employeeId(r.getEmployeeId())
                            .employeeCode(emp != null ? emp.getEmployeeCode() : null)
                            .employeeName(empName)
                            .attendanceDate(r.getAttendanceDate())
                            .missingType(missingType)
                            .currentStatus(r.getStatus())
                            .resolutionRequired(true)
                            .build();
                })
                .toList();
    }

    private boolean isUnresolvedMissingPunch(AttendanceRecord r, OffsetDateTime now) {
        if (r == null) return false;
        boolean hasIn = r.getCheckInTime() != null;
        boolean hasOut = r.getCheckOutTime() != null;
        if (!hasIn && hasOut) {
            return true;
        }
        if (hasIn && !hasOut) {
            if (r.getShiftEndAt() != null && now.isBefore(r.getShiftEndAt())) {
                return false;
            }
            return true;
        }
        return Boolean.TRUE.equals(r.getIsMissingPunch());
    }

    private String resolveMissingType(AttendanceRecord r) {
        if (r.getCheckInTime() == null && r.getCheckOutTime() != null) return "MISSING_IN";
        if (r.getCheckInTime() != null && r.getCheckOutTime() == null) return "MISSING_OUT";
        return "MISSING_PUNCH";
    }

    private record ComputedComponent(UUID componentId, String code, String name, SalaryComponentType type, BigDecimal amount) {}

    private record AttendanceSummary(BigDecimal presentDays, BigDecimal absentDays, BigDecimal paidLeaveDays,
                                     BigDecimal lwpDays, BigDecimal overtimeHours) {}

    private record StatutoryResult(BigDecimal pfEmployee, BigDecimal pfEmployer, BigDecimal esiEmployee,
                                   BigDecimal esiEmployer, BigDecimal pt, BigDecimal tds, BigDecimal lwfEmployee,
                                   BigDecimal lwfEmployer, BigDecimal gratuityAccrual) {}
}
