package com.mark2.hrms.payroll.service;

import com.mark2.hrms.attendance.entity.AttendanceRecord;
import com.mark2.hrms.attendance.repository.AttendanceRecordRepository;
import com.mark2.hrms.common.enums.*;
import com.mark2.hrms.common.tenant.CompanyContextHolder;
import com.mark2.hrms.employee.entity.Employee;
import com.mark2.hrms.employee.repository.EmployeeRepository;
import com.mark2.hrms.leave.entity.LeaveApplication;
import com.mark2.hrms.leave.entity.LeaveType;
import com.mark2.hrms.leave.repository.LeaveApplicationRepository;
import com.mark2.hrms.leave.repository.LeaveTypeRepository;
import com.mark2.hrms.org.entity.Branch;
import com.mark2.hrms.org.entity.HrCompanySettings;
import com.mark2.hrms.org.repository.BranchRepository;
import com.mark2.hrms.org.repository.HrCompanySettingsRepository;
import com.mark2.hrms.payroll.dto.response.PayrollRunResponse;
import com.mark2.hrms.payroll.entity.*;
import com.mark2.hrms.payroll.mapper.PayrollRunMapper;
import com.mark2.hrms.payroll.repository.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PayrollCalculationServiceTest {

    @Mock private PayrollRunRepository payrollRunRepository;
    @Mock private PayrollItemRepository payrollItemRepository;
    @Mock private PayrollItemComponentRepository payrollItemComponentRepository;
    @Mock private EmployeeRepository employeeRepository;
    @Mock private EmployeeSalaryRepository employeeSalaryRepository;
    @Mock private SalaryStructureRepository salaryStructureRepository;
    @Mock private SalaryStructureComponentRepository salaryStructureComponentRepository;
    @Mock private SalaryComponentRepository salaryComponentRepository;
    @Mock private AttendanceRecordRepository attendanceRecordRepository;
    @Mock private LeaveApplicationRepository leaveApplicationRepository;
    @Mock private LeaveTypeRepository leaveTypeRepository;
    @Mock private OvertimeRecordRepository overtimeRecordRepository;
    @Mock private SalaryAdvanceRepository salaryAdvanceRepository;
    @Mock private EmployeeLoanRepository employeeLoanRepository;
    @Mock private PayrollArrearRepository payrollArrearRepository;
    @Mock private StatutoryRuleConfigRepository statutoryRuleConfigRepository;
    @Mock private HrCompanySettingsRepository companySettingsRepository;
    @Mock private BranchRepository branchRepository;
    @Mock private PayrollRunMapper payrollRunMapper;

    private PayrollCalculationService service;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        service = new PayrollCalculationService(
                payrollRunRepository,
                payrollItemRepository,
                payrollItemComponentRepository,
                employeeRepository,
                employeeSalaryRepository,
                salaryStructureRepository,
                salaryStructureComponentRepository,
                salaryComponentRepository,
                attendanceRecordRepository,
                leaveApplicationRepository,
                leaveTypeRepository,
                overtimeRecordRepository,
                salaryAdvanceRepository,
                employeeLoanRepository,
                payrollArrearRepository,
                statutoryRuleConfigRepository,
                companySettingsRepository,
                branchRepository,
                payrollRunMapper,
                objectMapper
        );
    }

    @AfterEach
    void tearDown() {
        CompanyContextHolder.clear();
    }

    @Test
    void calculateAndFinalizeRun_computesEarningsStatutoryDeductionsSnapshotsAndSha256Hashes() {
        UUID companyId = UUID.randomUUID();
        UUID runId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID branchId = UUID.randomUUID();
        UUID structureId = UUID.randomUUID();
        UUID basicCompId = UUID.randomUUID();
        UUID hraCompId = UUID.randomUUID();
        UUID salaryId = UUID.randomUUID();
        UUID paidLeaveTypeId = UUID.randomUUID();
        UUID unpaidLeaveTypeId = UUID.randomUUID();
        CompanyContextHolder.setCompanyId(companyId);

        PayrollRun run = PayrollRun.builder()
                .payrollMonth(12)
                .payrollYear(2026)
                .periodStart(LocalDate.of(2026, 12, 1))
                .periodEnd(LocalDate.of(2026, 12, 31))
                .status(PayrollRunStatus.DRAFT)
                .build();
        run.setId(runId);
        run.setCompanyId(companyId);

        Employee emp = Employee.builder()
                .employeeCode("EMP-001")
                .firstName("Asha")
                .status(EmployeeStatus.ACTIVE)
                .branchId(branchId)
                .build();
        emp.setId(empId);
        emp.setCompanyId(companyId);

        Branch branch = Branch.builder().code("BLR").name("Bengaluru").state("KA").build();
        branch.setId(branchId);

        EmployeeSalary salary = EmployeeSalary.builder()
                .employeeId(empId)
                .salaryStructureId(structureId)
                .effectiveFrom(LocalDate.of(2026, 1, 1))
                .ctcMonthly(new BigDecimal("20000.00"))
                .pfApplicable(true)
                .esiApplicable(true)
                .ptApplicable(true)
                .lwfApplicable(true)
                .tdsMonthlyOverride(new BigDecimal("500.00"))
                .isCurrent(true)
                .build();
        salary.setId(salaryId);

        SalaryStructure structure = SalaryStructure.builder()
                .code("STD")
                .name("Standard")
                .overtimeMultiplier(new BigDecimal("1.50"))
                .build();
        structure.setId(structureId);

        SalaryComponent basicComp = SalaryComponent.builder().code("BASIC").name("Basic").componentType(SalaryComponentType.EARNING).isActive(true).build();
        basicComp.setId(basicCompId);
        SalaryComponent hraComp = SalaryComponent.builder().code("HRA").name("HRA").componentType(SalaryComponentType.EARNING).isActive(true).build();
        hraComp.setId(hraCompId);

        SalaryStructureComponent sscBasic = SalaryStructureComponent.builder()
                .salaryStructureId(structureId).salaryComponentId(basicCompId)
                .calculationMode("PCT_OF_CTC").percentage(new BigDecimal("50")).sortOrder(1).build();
        SalaryStructureComponent sscHra = SalaryStructureComponent.builder()
                .salaryStructureId(structureId).salaryComponentId(hraCompId)
                .calculationMode("PCT_OF_CTC").percentage(new BigDecimal("50")).sortOrder(2).build();

        AttendanceRecord att1 = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(LocalDate.of(2026, 12, 2))
                .status(AttendanceStatus.PRESENT).overtimeHours(new BigDecimal("4.00")).build();
        AttendanceRecord att2 = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(LocalDate.of(2026, 12, 3))
                .status(AttendanceStatus.ABSENT).overtimeHours(BigDecimal.ZERO).build();

        LeaveApplication paidLeave = LeaveApplication.builder()
                .employeeId(empId).leaveTypeId(paidLeaveTypeId)
                .fromDate(LocalDate.of(2026, 12, 4)).toDate(LocalDate.of(2026, 12, 4))
                .totalDays(BigDecimal.ONE).status(ApprovalStatus.APPROVED).build();
        paidLeave.setCompanyId(companyId);

        LeaveApplication unpaidLeave = LeaveApplication.builder()
                .employeeId(empId).leaveTypeId(unpaidLeaveTypeId)
                .fromDate(LocalDate.of(2026, 12, 5)).toDate(LocalDate.of(2026, 12, 5))
                .totalDays(BigDecimal.ONE).status(ApprovalStatus.APPROVED).build();
        unpaidLeave.setCompanyId(companyId);

        SalaryAdvance adv = SalaryAdvance.builder()
                .employeeId(empId).amount(new BigDecimal("1000.00")).recoveredAmount(BigDecimal.ZERO)
                .deductionMonth(12).deductionYear(2026).status(ApprovalStatus.APPROVED).build();

        EmployeeLoan loan = EmployeeLoan.builder()
                .employeeId(empId).loanCode("LN-1").principalAmount(new BigDecimal("10000.00"))
                .emiAmount(new BigDecimal("1500.00")).outstandingAmount(new BigDecimal("6000.00"))
                .startMonth(1).startYear(2026).status("ACTIVE").build();

        PayrollArrear arrear = PayrollArrear.builder()
                .employeeId(empId).arrearMonth(12).arrearYear(2026)
                .amount(new BigDecimal("500.00")).status("PENDING").build();

        List<StatutoryRuleConfig> rules = List.of(
                StatutoryRuleConfig.builder().ruleType(StatutoryRuleType.PF).stateCode("ALL")
                        .effectiveFrom(LocalDate.of(2026, 1, 1))
                        .ruleConfigJson(objectMapper.readTree("{\"employeeRate\":12,\"employerRate\":12,\"wageCeiling\":15000}")).isActive(true).build(),
                StatutoryRuleConfig.builder().ruleType(StatutoryRuleType.ESI).stateCode("ALL")
                        .effectiveFrom(LocalDate.of(2026, 1, 1))
                        .ruleConfigJson(objectMapper.readTree("{\"employeeRate\":0.75,\"employerRate\":3.25,\"grossCeiling\":21000}")).isActive(true).build(),
                StatutoryRuleConfig.builder().ruleType(StatutoryRuleType.PROFESSIONAL_TAX).stateCode("KA")
                        .effectiveFrom(LocalDate.of(2026, 1, 1))
                        .ruleConfigJson(objectMapper.readTree("{\"monthlyAmount\":200}")).isActive(true).build(),
                StatutoryRuleConfig.builder().ruleType(StatutoryRuleType.LWF).stateCode("KA")
                        .effectiveFrom(LocalDate.of(2026, 1, 1))
                        .ruleConfigJson(objectMapper.readTree("{\"employeeAmount\":20,\"employerAmount\":40}")).isActive(true).build(),
                StatutoryRuleConfig.builder().ruleType(StatutoryRuleType.GRATUITY).stateCode("ALL")
                        .effectiveFrom(LocalDate.of(2026, 1, 1))
                        .ruleConfigJson(objectMapper.readTree("{\"rate\":4.81}")).isActive(true).build()
        );

        when(payrollRunRepository.findByIdAndCompanyIdAndIsDeletedFalse(runId, companyId)).thenReturn(Optional.of(run));
        when(companySettingsRepository.findByCompanyId(companyId))
                .thenReturn(Optional.of(HrCompanySettings.builder().workingDaysPerMonth(25).build()));
        when(employeeRepository.findAllByCompanyIdAndIsDeletedFalse(companyId)).thenReturn(List.of(emp));
        when(employeeSalaryRepository.findAllByCompanyIdAndIsDeletedFalse(companyId)).thenReturn(List.of(salary));
        when(salaryStructureRepository.findByIdAndCompanyIdAndIsDeletedFalse(structureId, companyId)).thenReturn(Optional.of(structure));
        when(salaryStructureComponentRepository.findAllByCompanyIdAndSalaryStructureIdOrderBySortOrderAsc(companyId, structureId))
                .thenReturn(List.of(sscBasic, sscHra));
        when(salaryComponentRepository.findByIdAndCompanyIdAndIsDeletedFalse(basicCompId, companyId)).thenReturn(Optional.of(basicComp));
        when(salaryComponentRepository.findByIdAndCompanyIdAndIsDeletedFalse(hraCompId, companyId)).thenReturn(Optional.of(hraComp));
        when(attendanceRecordRepository.findAllByCompanyIdAndAttendanceDateBetweenAndIsDeletedFalse(companyId, run.getPeriodStart(), run.getPeriodEnd()))
                .thenReturn(List.of(att1, att2));
        when(leaveApplicationRepository.findAllByCompanyIdAndStatusAndFromDateLessThanEqualAndToDateGreaterThanEqualAndIsDeletedFalse(
                companyId, ApprovalStatus.APPROVED, run.getPeriodEnd(), run.getPeriodStart()))
                .thenReturn(List.of(paidLeave, unpaidLeave));
        when(leaveTypeRepository.findByIdAndCompanyIdAndIsDeletedFalse(paidLeaveTypeId, companyId))
                .thenReturn(Optional.of(LeaveType.builder().isPaid(true).build()));
        when(leaveTypeRepository.findByIdAndCompanyIdAndIsDeletedFalse(unpaidLeaveTypeId, companyId))
                .thenReturn(Optional.of(LeaveType.builder().isPaid(false).build()));
        when(overtimeRecordRepository.findAllByCompanyIdAndStatusAndOvertimeDateBetweenAndIsDeletedFalse(
                companyId, ApprovalStatus.APPROVED, run.getPeriodStart(), run.getPeriodEnd()))
                .thenReturn(List.of());
        when(salaryAdvanceRepository.findAllByCompanyIdAndStatusAndIsDeletedFalse(companyId, ApprovalStatus.APPROVED))
                .thenReturn(List.of(adv));
        when(employeeLoanRepository.findAllByCompanyIdAndStatusAndIsDeletedFalse(companyId, "ACTIVE"))
                .thenReturn(List.of(loan));
        when(payrollArrearRepository.findAllByCompanyIdAndArrearMonthAndArrearYear(companyId, 12, 2026))
                .thenReturn(List.of(arrear));
        when(statutoryRuleConfigRepository.findAllByCompanyIdAndIsActiveTrueAndIsDeletedFalse(companyId))
                .thenReturn(rules);
        when(branchRepository.findByIdAndCompanyIdAndIsDeletedFalse(branchId, companyId)).thenReturn(Optional.of(branch));
        when(payrollItemRepository.findByCompanyIdAndPayrollRunIdAndEmployeeIdAndIsDeletedFalse(companyId, runId, empId))
                .thenReturn(Optional.empty());
        when(payrollItemRepository.save(any(PayrollItem.class))).thenAnswer(inv -> {
            PayrollItem it = inv.getArgument(0);
            if (it.getId() == null) it.setId(UUID.randomUUID());
            return it;
        });
        when(payrollRunRepository.save(any(PayrollRun.class))).thenAnswer(inv -> inv.getArgument(0));
        when(payrollRunMapper.toResponse(any(PayrollRun.class))).thenAnswer(inv -> {
            PayrollRun r = inv.getArgument(0);
            PayrollRunResponse resp = new PayrollRunResponse();
            resp.setId(r.getId());
            resp.setStatus(r.getStatus());
            resp.setTotalGross(r.getTotalGross());
            resp.setTotalDeductions(r.getTotalDeductions());
            resp.setTotalNet(r.getTotalNet());
            return resp;
        });

        PayrollRunResponse calculated = service.calculateRun(runId);

        assertThat(calculated.getStatus()).isEqualTo(PayrollRunStatus.PROCESSING);
        ArgumentCaptor<PayrollItem> itemCaptor = ArgumentCaptor.forClass(PayrollItem.class);
        verify(payrollItemRepository).save(itemCaptor.capture());
        PayrollItem savedItem = itemCaptor.getValue();

        assertThat(savedItem.getPresentDays()).isEqualByComparingTo("1.00");
        assertThat(savedItem.getPaidLeaveDays()).isEqualByComparingTo("1.00");
        assertThat(savedItem.getLwpDays()).isEqualByComparingTo("2.00");
        assertThat(savedItem.getPfDeduction()).isEqualByComparingTo("1200.00");
        assertThat(savedItem.getPtDeduction()).isEqualByComparingTo("200.00");
        assertThat(savedItem.getTdsDeduction()).isEqualByComparingTo("500.00");
        assertThat(savedItem.getLwfEmployeeDeduction()).isEqualByComparingTo("20.00");
        assertThat(savedItem.getGratuityAccrual()).isEqualByComparingTo("481.00");
        assertThat(savedItem.getAdvanceDeduction()).isEqualByComparingTo("1000.00");
        assertThat(savedItem.getLoanDeduction()).isEqualByComparingTo("1500.00");
        assertThat(savedItem.getArrearsPay()).isEqualByComparingTo("500.00");
        assertThat(savedItem.getSalarySnapshotJson()).isNotNull();
        assertThat(savedItem.getStatutorySnapshotJson()).isNotNull();
        assertThat(savedItem.getSalarySnapshotHash()).hasSize(64);
        assertThat(savedItem.getStatutorySnapshotHash()).hasSize(64);

        // Now finalize run
        when(payrollItemRepository.findAllByCompanyIdAndPayrollRunIdAndIsDeletedFalse(companyId, runId))
                .thenReturn(List.of(savedItem));
        PayrollRunResponse finalized = service.finalizeRun(runId);
        assertThat(finalized.getStatus()).isEqualTo(PayrollRunStatus.APPROVED);
        assertThat(savedItem.getFinalizedAt()).isNotNull();
    }

    @Test
    void summarizeAttendance_countsHalfDayAsHalfPaidDayAndLateAsFullPaidDay() {
        UUID empId = UUID.randomUUID();
        LocalDate start = LocalDate.of(2026, 12, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);

        AttendanceRecord halfDayLate = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(LocalDate.of(2026, 12, 10))
                .status(AttendanceStatus.HALF_DAY).lateMinutes(45).overtimeHours(BigDecimal.ZERO).build();
        AttendanceRecord fullDayLate = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(LocalDate.of(2026, 12, 11))
                .status(AttendanceStatus.LATE).lateMinutes(30).overtimeHours(BigDecimal.ZERO).build();

        Object halfSummary = org.springframework.test.util.ReflectionTestUtils.invokeMethod(
                service, "summarizeAttendance",
                empId, List.of(halfDayLate), List.of(), new java.util.HashMap<>(), start, end, new BigDecimal("26"));
        Object lateSummary = org.springframework.test.util.ReflectionTestUtils.invokeMethod(
                service, "summarizeAttendance",
                empId, List.of(fullDayLate), List.of(), new java.util.HashMap<>(), start, end, new BigDecimal("26"));

        BigDecimal halfPaidDays = (BigDecimal) org.springframework.test.util.ReflectionTestUtils.getField(halfSummary, "presentDays");
        BigDecimal latePaidDays = (BigDecimal) org.springframework.test.util.ReflectionTestUtils.getField(lateSummary, "presentDays");

        assertThat(halfPaidDays).isEqualByComparingTo("0.50");
        assertThat(latePaidDays).isEqualByComparingTo("1.00");
    }

    @Test
    void summarizeAttendance_excludesUnresolvedMissingPunchWithoutAutoDeduction() {
        UUID empId = UUID.randomUUID();
        LocalDate start = LocalDate.of(2026, 12, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);
        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);

        AttendanceRecord unresolvedMissingOut = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(LocalDate.of(2026, 12, 10))
                .checkInTime(OffsetDateTime.of(2026, 12, 10, 9, 0, 0, 0, ist))
                .checkOutTime(null)
                .shiftEndAt(OffsetDateTime.of(2026, 12, 10, 17, 0, 0, 0, ist))
                .isMissingPunch(true)
                .status(AttendanceStatus.PRESENT)
                .overtimeHours(BigDecimal.ZERO)
                .build();

        AttendanceRecord completeDay = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(LocalDate.of(2026, 12, 11))
                .checkInTime(OffsetDateTime.of(2026, 12, 11, 9, 0, 0, 0, ist))
                .checkOutTime(OffsetDateTime.of(2026, 12, 11, 17, 0, 0, 0, ist))
                .shiftEndAt(OffsetDateTime.of(2026, 12, 11, 17, 0, 0, 0, ist))
                .isMissingPunch(false)
                .status(AttendanceStatus.PRESENT)
                .overtimeHours(BigDecimal.ZERO)
                .build();

        Object summary = org.springframework.test.util.ReflectionTestUtils.invokeMethod(
                service, "summarizeAttendance",
                empId, List.of(unresolvedMissingOut, completeDay), List.of(), new java.util.HashMap<>(), start, end, new BigDecimal("26"));

        BigDecimal presentDays = (BigDecimal) org.springframework.test.util.ReflectionTestUtils.getField(summary, "presentDays");
        BigDecimal absentDays = (BigDecimal) org.springframework.test.util.ReflectionTestUtils.getField(summary, "absentDays");

        assertThat(presentDays).isEqualByComparingTo("1.00");
        assertThat(absentDays).isEqualByComparingTo("0.00");
    }

    @Test
    void previewAndFinalizeRun_blocksUnresolvedAttendanceAndSucceedsAfterRegularization() {
        UUID companyId = UUID.randomUUID();
        UUID runId = UUID.randomUUID();
        UUID empId = UUID.randomUUID();
        UUID otherEmpId = UUID.randomUUID();
        CompanyContextHolder.setCompanyId(companyId);

        LocalDate start = LocalDate.of(2026, 12, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);
        PayrollRun run = PayrollRun.builder()
                .payrollMonth(12).payrollYear(2026).periodStart(start).periodEnd(end)
                .status(PayrollRunStatus.PROCESSING).build();
        run.setId(runId);
        run.setCompanyId(companyId);

        Employee emp = Employee.builder().employeeCode("EMP-001").firstName("Asha").status(EmployeeStatus.ACTIVE).build();
        emp.setId(empId);
        emp.setCompanyId(companyId);

        PayrollItem item = PayrollItem.builder()
                .payrollRunId(runId).employeeId(empId)
                .grossEarnings(new BigDecimal("10000.00")).netPay(new BigDecimal("9000.00"))
                .salarySnapshotJson(tools.jackson.databind.node.JsonNodeFactory.instance.objectNode())
                .salarySnapshotHash("hash1")
                .statutorySnapshotJson(tools.jackson.databind.node.JsonNodeFactory.instance.objectNode())
                .statutorySnapshotHash("hash2")
                .build();
        item.setId(UUID.randomUUID());

        ZoneOffset ist = ZoneOffset.ofHoursMinutes(5, 30);
        AttendanceRecord unresolved = AttendanceRecord.builder()
                .employeeId(empId).attendanceDate(LocalDate.of(2026, 12, 10))
                .checkInTime(OffsetDateTime.of(2026, 12, 10, 9, 0, 0, 0, ist))
                .checkOutTime(null).isMissingPunch(true).status(AttendanceStatus.PRESENT).build();

        // Unaffected employee not in this payroll run should not block it
        AttendanceRecord unrelatedEmpUnresolved = AttendanceRecord.builder()
                .employeeId(otherEmpId).attendanceDate(LocalDate.of(2026, 12, 10))
                .checkInTime(null).checkOutTime(OffsetDateTime.of(2026, 12, 10, 17, 0, 0, 0, ist))
                .isMissingPunch(true).status(AttendanceStatus.PRESENT).build();

        when(payrollRunRepository.findByIdAndCompanyIdAndIsDeletedFalse(runId, companyId)).thenReturn(Optional.of(run));
        when(payrollItemRepository.findAllByCompanyIdAndPayrollRunIdAndIsDeletedFalse(companyId, runId)).thenReturn(List.of(item));
        when(employeeRepository.findAllByCompanyIdAndIsDeletedFalse(companyId)).thenReturn(List.of(emp));
        when(attendanceRecordRepository.findAllByCompanyIdAndAttendanceDateBetweenAndIsDeletedFalse(companyId, start, end))
                .thenReturn(List.of(unresolved, unrelatedEmpUnresolved));
        when(payrollRunMapper.toResponse(any(PayrollRun.class))).thenAnswer(inv -> {
            PayrollRun r = inv.getArgument(0);
            PayrollRunResponse resp = new PayrollRunResponse();
            resp.setId(r.getId());
            resp.setStatus(r.getStatus());
            return resp;
        });

        PayrollRunResponse preview = service.previewRun(runId);
        assertThat(preview.getProvisional()).isTrue();
        assertThat(preview.getUnresolvedAttendanceCount()).isEqualTo(1);
        assertThat(preview.getUnresolvedAttendance().get(0).getMissingType()).isEqualTo("MISSING_OUT");

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> service.finalizeRun(runId))
                .isInstanceOf(com.mark2.hrms.common.web.UnresolvedAttendanceException.class)
                .hasMessageContaining("Payroll cannot be finalized because unresolved attendance punches exist");

        // Regularize record and retry finalization -> succeeds
        unresolved.setCheckOutTime(OffsetDateTime.of(2026, 12, 10, 17, 0, 0, 0, ist));
        unresolved.setIsMissingPunch(false);
        when(payrollRunRepository.save(any(PayrollRun.class))).thenAnswer(inv -> inv.getArgument(0));
        when(payrollItemRepository.save(any(PayrollItem.class))).thenAnswer(inv -> inv.getArgument(0));

        PayrollRunResponse finalized = service.finalizeRun(runId);
        assertThat(finalized.getStatus()).isEqualTo(PayrollRunStatus.APPROVED);
        assertThat(finalized.getProvisional()).isFalse();
        assertThat(finalized.getUnresolvedAttendanceCount()).isZero();
    }
}
