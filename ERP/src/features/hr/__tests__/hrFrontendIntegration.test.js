import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import PATHS from '../../../routes/paths.js';
import { hrTabs, detectModuleFromTabs } from '../../../components/module-tabs/tabConfig.js';
import { mapEventNameToTabKey, resolveTabAutomations } from '../../../components/module-tabs/tabAutomationResolver.js';
import { hasHrModuleEntitlement } from '../utils/hrEntitlement.js';
import { buildHrPayload, extractHrApiError, extractEntityRecords, applySsoUserAutoFill } from '../components/hrCrudUtils.js';
import fs from 'node:fs';
import path from 'node:path';

const resolveErp = (rel) => path.resolve(import.meta.dirname, '../../../../../', rel);
import {
  getMissingPunchInfo,
  MISSING_PUNCH_CELL_META,
} from '../components/attendanceCalendarUtils.js';
import {
  getEndpointContract,
  normalizeRequestParams,
  unwrapResponseByContract,
} from '../../../api/common/baseApi.js';

describe('HR & Payroll Frontend Architecture & Integration Suite', () => {
  it('1. PATHS.HR includes all HR & Payroll routes', () => {
    assert.equal(PATHS.HR.ROOT, '/hr');
    assert.equal(PATHS.HR.DASHBOARD, '/hr/dashboard');
    assert.equal(PATHS.HR.ORGANIZATION, '/hr/organization');
    assert.equal(PATHS.HR.EMPLOYEES, '/hr/employees');
    assert.equal(PATHS.HR.EMPLOYEE_PROFILE('emp-1'), '/hr/employees/emp-1');
    assert.equal(PATHS.HR.ESS, '/hr/ess');
    assert.equal(PATHS.HR.ATTENDANCE, '/hr/attendance');
    assert.equal(PATHS.HR.BIOMETRICS, '/hr/biometrics');
    assert.equal(PATHS.HR.LEAVE, '/hr/leave');
    assert.equal(PATHS.HR.PAYROLL, '/hr/payroll');
    assert.equal(PATHS.HR.LOANS_FNF, '/hr/loans-fnf');
    assert.equal(PATHS.HR.SHIFTS, '/hr/shifts');
    assert.equal(PATHS.HR.WORKFORCE, '/hr/workforce');
    assert.equal(PATHS.HR.REPORTS, '/hr/reports');
    assert.equal(PATHS.HR.AUDIT_LOGS, '/hr/audit-logs');
    assert.equal(PATHS.HR.AUDIT, '/hr/audit');
  });

  it('2. /api/hr endpoint contract uses 1-based pagination and Strapi ApiResponse envelope', () => {
    const contract = getEndpointContract('/api/hr/employees');
    assert.equal(contract.prefix, '/api/hr');
    assert.equal(contract.pageBase, 1);
    assert.equal(contract.sizeParam, 'size');
    assert.equal(contract.responseShape, 'API_PAGINATED');

    const normalized = normalizeRequestParams('/api/hr/employees', { page: 0, pageSize: 25 });
    assert.equal(normalized.page, 1);
    assert.equal(normalized.size, 25);
    assert.equal(normalized.pageSize, undefined);
  });

  it('3. unwrapResponseByContract unwraps hrms-service paged ApiResponse cleanly', () => {
    const raw = {
      success: true,
      message: 'Employees retrieved successfully',
      data: [{ id: 'e1', employeeCode: 'EMP-001' }],
      pagination: { page: 1, size: 10, totalElements: 1, totalPages: 1 },
    };
    const unwrapped = unwrapResponseByContract('/api/hr/employees', raw);
    assert.ok(Array.isArray(unwrapped));
    assert.equal(unwrapped.length, 1);
    assert.equal(unwrapped[0].employeeCode, 'EMP-001');
    assert.deepEqual(unwrapped._pageInfo, {
      page: 1,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    });
  });

  it('4. hrTabs covers all HR modules including Reports and Audit Logs and resolves HR', () => {
    assert.ok(Array.isArray(hrTabs) && hrTabs.length >= 11);
    assert.ok(hrTabs.some((t) => t.key === 'hr-reports' && t.path === '/hr/reports'));
    assert.ok(hrTabs.some((t) => t.key === 'hr-audit' && t.path === '/hr/audit-logs'));
    assert.equal(detectModuleFromTabs(hrTabs), 'HR');
  });

  it('5. mapEventNameToTabKey and resolveTabAutomations map HR, Leave, Attendance & Payroll triggers', () => {
    assert.equal(mapEventNameToTabKey('HR_PAYROLL_CALCULATED'), 'runs');
    assert.equal(mapEventNameToTabKey('HR_PAYROLL_FINALIZED'), 'runs');
    assert.equal(mapEventNameToTabKey('HR_PAYROLL_REVERSED'), 'runs');
    assert.equal(mapEventNameToTabKey('HR_PAYROLL_JOURNAL_POSTED'), 'postings');
    assert.equal(mapEventNameToTabKey('HR_PAYSLIPS_READY'), 'payslips');
    assert.equal(mapEventNameToTabKey('HR_LEAVE_REQUESTED'), 'applications');
    assert.equal(mapEventNameToTabKey('HR_LEAVE_DECISION_RECORDED'), 'applications');
    assert.equal(mapEventNameToTabKey('HR_ATTENDANCE_ANOMALY_DETECTED'), 'records');

    const resolved = resolveTabAutomations([
      { id: 'wf-1', name: 'Payroll Calculated', status: 'ACTIVE', triggerConfig: JSON.stringify({ eventName: 'HR_PAYROLL_CALCULATED' }) },
      { id: 'wf-2', name: 'Payroll Finalized', status: 'ACTIVE', triggerConfig: JSON.stringify({ eventName: 'HR_PAYROLL_FINALIZED' }) },
      { id: 'wf-3', name: 'Journal Posted', status: 'ACTIVE', triggerConfig: JSON.stringify({ eventName: 'HR_PAYROLL_JOURNAL_POSTED' }) },
      { id: 'wf-4', name: 'Payslips Ready', status: 'ACTIVE', triggerConfig: JSON.stringify({ eventName: 'HR_PAYSLIPS_READY' }) },
      { id: 'wf-5', name: 'Leave Requested', status: 'ACTIVE', triggerConfig: JSON.stringify({ eventName: 'HR_LEAVE_REQUESTED' }) },
      { id: 'wf-6', name: 'Attendance Anomaly', status: 'ACTIVE', triggerConfig: JSON.stringify({ eventName: 'HR_ATTENDANCE_ANOMALY_DETECTED' }) },
      { id: 'wf-7', name: 'Inactive Draft', status: 'INACTIVE', triggerConfig: JSON.stringify({ eventName: 'HR_PAYROLL_REVERSED' }) },
    ]);

    assert.equal(resolved.runs.count, 2);
    assert.equal(resolved.postings.count, 1);
    assert.equal(resolved.payslips.count, 1);
    assert.equal(resolved.applications.count, 1);
    assert.equal(resolved.records.count, 1);
  });

  it('6. ModuleTabs enables HR automation badges and HR pages wire HrWorkflowCell', () => {
    const moduleTabsSrc = fs.readFileSync(resolveErp('ERP/src/components/module-tabs/ModuleTabs.jsx'), 'utf8');
    assert.match(moduleTabsSrc, /supportsAutomationBadges[\s\S]*'HR'/);

    for (const rel of [
      'ERP/src/features/hr/pages/PayrollPage.jsx',
      'ERP/src/features/hr/pages/LeaveManagement.jsx',
      'ERP/src/features/hr/pages/AttendancePage.jsx',
    ]) {
      const src = fs.readFileSync(resolveErp(rel), 'utf8');
      assert.match(src, /useHrTabWorkflows/);
      assert.match(src, /HrWorkflowCell/);
    }
  });

  it('7. hasHrModuleEntitlement strictly gates auto-checkin on active HR/HRMS subscription', () => {
    assert.equal(hasHrModuleEntitlement(null), false);
    assert.equal(hasHrModuleEntitlement({ activeCompanyId: 'c1', modules: [] }), false);
    assert.equal(hasHrModuleEntitlement({ activeCompanyId: 'c1', currentCompany: { id: 'c1', modules: [{ code: 'ACCOUNT', active: true }] } }), false);
    assert.equal(hasHrModuleEntitlement({ activeCompanyId: 'c1', currentCompany: { id: 'c1', modules: [{ code: 'HR', active: false }] } }), false);
    assert.equal(hasHrModuleEntitlement({ activeCompanyId: 'c1', subscription: { status: 'EXPIRED' }, modules: ['HR'] }), false);
    assert.equal(hasHrModuleEntitlement({ activeCompanyId: 'c1', accessMode: 'READ_ONLY', modules: ['HR'] }), false);
    assert.equal(hasHrModuleEntitlement({ activeCompanyId: 'c1', currentCompany: { id: 'c1', modules: [{ code: 'HR', active: true }] }, subscription: { status: 'ACTIVE' } }), true);
    assert.equal(hasHrModuleEntitlement({ activeCompanyId: 'c1', modules: ['HRMS'] }), true);

    const appRoutesSrc = fs.readFileSync(resolveErp('ERP/src/routes/AppRoutes.jsx'), 'utf8');
    assert.match(appRoutesSrc, /hasHrModuleEntitlement\(authContext\)/);
    assert.match(appRoutesSrc, /getBrowserGeoCoordinates/);
  });

  it('8. Geofencing fields and Web Check-In (GPS) are wired in HR UI pages', () => {
    const orgSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/pages/HrOrganizationPage.jsx'), 'utf8');
    assert.match(orgSrc, /geofenceRadiusMeters/);
    assert.match(orgSrc, /geofencingEnabled/);
    assert.match(orgSrc, /defaultGeofenceRadiusMeters/);

    const empSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/pages/EmployeeList.jsx'), 'utf8');
    assert.match(empSrc, /geofenceExempt/);

    const attSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/pages/AttendancePage.jsx'), 'utf8');
    assert.match(attSrc, /Web Check-In \(GPS\)/);
    assert.match(attSrc, /OUTSIDE_GEOFENCE/);
  });

  it('9. buildHrPayload normalizes branch payload (empty strings -> null, numeric parsing, auto-code)', () => {
    const branchFields = [
      { name: 'code', label: 'Branch Code', autoCodeEntity: 'BRANCH' },
      { name: 'name', label: 'Branch Name', required: true },
      { name: 'city', label: 'City', omitWhenEmpty: false },
      { name: 'postalCode', label: 'Postal Code', omitWhenEmpty: false },
      { name: 'phone', label: 'Phone', omitWhenEmpty: false },
      { name: 'email', label: 'Email', type: 'email', omitWhenEmpty: false },
      { name: 'inventoryWarehouseId', label: 'Default Inventory Warehouse', type: 'searchable-select', omitWhenEmpty: false },
      { name: 'latitude', label: 'Latitude', type: 'number', omitWhenEmpty: false },
      { name: 'longitude', label: 'Longitude', type: 'number', omitWhenEmpty: false },
      { name: 'geofenceRadiusMeters', label: 'Geofence Radius (meters)', type: 'number', omitWhenEmpty: false },
    ];

    const valid = buildHrPayload(
      branchFields,
      {
        code: '',
        name: '  Kasera Industries - Paijawa Zero Mile  ',
        city: 'Patna',
        postalCode: '800008',
        phone: '   ',
        email: '',
        inventoryWarehouseId: '',
        latitude: '25.5643',
        longitude: '85.2097',
        geofenceRadiusMeters: '150',
      },
      { isEditMode: false, autoCodeFlags: { code: true } }
    );

    assert.equal(valid.error, undefined);
    assert.deepEqual(valid.payload, {
      autoGenerateCode: true,
      code: null,
      name: 'Kasera Industries - Paijawa Zero Mile',
      city: 'Patna',
      postalCode: '800008',
      phone: null,
      email: null,
      inventoryWarehouseId: null,
      latitude: 25.5643,
      longitude: 85.2097,
      geofenceRadiusMeters: 150,
    });

    const invalidNum = buildHrPayload(
      branchFields,
      { name: 'Patna Branch', latitude: 'not-a-number' },
      { isEditMode: false, autoCodeFlags: { code: true } }
    );
    assert.equal(invalidNum.error, 'Latitude must be a valid number.');

    const missingName = buildHrPayload(
      branchFields,
      { name: '   ' },
      { isEditMode: false, autoCodeFlags: { code: true } }
    );
    assert.equal(missingName.error, 'Branch Name is required.');
  });

  it('10. HrCrudModal preserves form state across parent re-renders and extracts field-level errors', () => {
    const modalSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/components/HrCrudModal.jsx'), 'utf8');
    assert.match(modalSrc, /prevInitKeyRef/);
    assert.doesNotMatch(modalSrc, /\},\s*\[isOpen,\s*initialData,\s*fields\]\)/);

    const msg = extractHrApiError({
      status: 400,
      data: {
        message: 'Validation failed',
        errors: ['email: must be a well-formed email address'],
      },
    });
    assert.equal(msg, 'Validation failed: email: must be a well-formed email address');
  });

  it('11. extractEntityRecords unwraps all common API response shapes cleanly', () => {
    assert.deepEqual(extractEntityRecords([{ id: '1' }]), [{ id: '1' }]);
    assert.deepEqual(extractEntityRecords({ data: { data: [{ id: '2' }] } }), [{ id: '2' }]);
    assert.deepEqual(extractEntityRecords({ data: { content: [{ id: '3' }] } }), [{ id: '3' }]);
    assert.deepEqual(extractEntityRecords({ data: { employees: [{ id: '4' }] } }), [{ id: '4' }]);
    assert.deepEqual(extractEntityRecords({ data: { costCenters: [{ id: '5' }] } }), [{ id: '5' }]);
    assert.deepEqual(extractEntityRecords({ data: { items: [{ id: '6' }] } }), [{ id: '6' }]);
    assert.deepEqual(extractEntityRecords({ data: { data: { content: [{ id: '7' }] } } }), [{ id: '7' }]);
    assert.deepEqual(extractEntityRecords(null), []);
  });

  it('12. Designation gradeLevel normalizes blank to null, parses integer, and rejects non-numeric text', () => {
    const designationFields = [
      { name: 'code', label: 'Code', autoCodeEntity: 'DESIGNATION' },
      { name: 'title', label: 'Title', required: true },
      { name: 'gradeLevel', label: 'Grade Level', type: 'number', min: 1, step: '1', integer: true, omitWhenEmpty: false },
    ];

    const numeric = buildHrPayload(
      designationFields,
      { title: 'Senior Engineer', gradeLevel: '2' },
      { isEditMode: false, autoCodeFlags: { code: true } }
    );
    assert.equal(numeric.error, undefined);
    assert.equal(numeric.payload.gradeLevel, 2);

    const blank = buildHrPayload(
      designationFields,
      { title: 'Associate Engineer', gradeLevel: '' },
      { isEditMode: false, autoCodeFlags: { code: true } }
    );
    assert.equal(blank.error, undefined);
    assert.equal(blank.payload.gradeLevel, null);

    const textInput = buildHrPayload(
      designationFields,
      { title: 'Mid Engineer', gradeLevel: 'MID' },
      { isEditMode: false, autoCodeFlags: { code: true } }
    );
    assert.equal(textInput.error, 'Grade Level must be a valid whole number.');

    const belowMin = buildHrPayload(
      designationFields,
      { title: 'Intern', gradeLevel: '0' },
      { isEditMode: false, autoCodeFlags: { code: true } }
    );
    assert.equal(belowMin.error, 'Grade Level must be at least 1.');
  });

  it('13. applySsoUserAutoFill populates firstName, lastName, workEmail and preserves manual edits on clear', () => {
    const initial = { firstName: '', lastName: '', workEmail: '', authUserId: 'u-1' };
    const step1 = applySsoUserAutoFill(initial, {}, {
      id: 'u-1',
      fullName: 'Jane Mary Doe',
      username: 'jane.doe',
      email: 'jane@kasera.com',
      empId: 'EMP-001',
    });
    assert.equal(step1.nextFormData.firstName, 'Jane');
    assert.equal(step1.nextFormData.lastName, 'Mary Doe');
    assert.equal(step1.nextFormData.workEmail, 'jane@kasera.com');

    // User manually overrides firstName, then selects a different SSO user
    const manuallyEdited = { ...step1.nextFormData, firstName: 'Janet', authUserId: 'u-2' };
    const step2 = applySsoUserAutoFill(manuallyEdited, step1.nextAutoFilled, {
      id: 'u-2',
      fullName: 'Rahul Kumar',
      username: 'rahul@kasera.com',
      email: '',
    });
    assert.equal(step2.nextFormData.firstName, 'Janet');
    assert.equal(step2.nextFormData.lastName, 'Kumar');
    assert.equal(step2.nextFormData.workEmail, 'rahul@kasera.com');

    // Clearing SSO selection clears untouched auto-filled fields but keeps manual edit
    const step3 = applySsoUserAutoFill(step2.nextFormData, step2.nextAutoFilled, null);
    assert.equal(step3.nextFormData.firstName, 'Janet');
    assert.equal(step3.nextFormData.lastName, '');
    assert.equal(step3.nextFormData.workEmail, '');
  });

  it('14. buildHrPayload defaults blank fixedAmount/percentage to 0 for salary structure components', () => {
    const fields = [
      { name: 'salaryStructureId', label: 'Salary Structure', type: 'entity-select', required: true },
      { name: 'salaryComponentId', label: 'Salary Component', type: 'entity-select', required: true },
      { name: 'calculationMode', label: 'Mode', required: true, defaultValue: 'PERCENT_OF_CTC' },
      { name: 'percentage', label: 'Percentage', type: 'number', step: '0.01', min: 0, defaultValue: 0, emptyValue: 0 },
      { name: 'fixedAmount', label: 'Fixed Amount', type: 'number', step: '0.01', min: 0, defaultValue: 0, emptyValue: 0 },
      { name: 'sortOrder', label: 'Sort Order', type: 'number', defaultValue: 1 },
    ];
    const { error, payload } = buildHrPayload(fields, {
      salaryStructureId: 'struct-1',
      salaryComponentId: 'comp-1',
      calculationMode: 'PERCENT_OF_CTC',
      percentage: '50',
      fixedAmount: '',
      sortOrder: '1',
    });
    assert.equal(error, undefined);
    assert.equal(payload.percentage, 50);
    assert.equal(payload.fixedAmount, 0);
    assert.equal(payload.sortOrder, 1);
  });

  it('15. buildHrPayload defaults blank tdsMonthlyOverride to 0 while keeping Monthly CTC 18000', () => {
    const fields = [
      { name: 'employeeId', label: 'Employee', type: 'entity-select', required: true },
      { name: 'salaryStructureId', label: 'Salary Structure', type: 'entity-select' },
      { name: 'effectiveFrom', label: 'Effective From', type: 'date', required: true },
      { name: 'ctcMonthly', label: 'Monthly CTC', type: 'number', step: '0.01', required: true },
      { name: 'tdsRegime', label: 'TDS Regime (NEW / OLD)', defaultValue: 'NEW' },
      { name: 'tdsMonthlyOverride', label: 'TDS Monthly Override', type: 'number', step: '0.01', min: 0, defaultValue: 0, emptyValue: 0 },
      { name: 'pfApplicable', label: 'PF Applicable', type: 'checkbox', defaultValue: true },
    ];
    const { error, payload } = buildHrPayload(fields, {
      employeeId: 'emp-1',
      salaryStructureId: 'ss-1',
      effectiveFrom: '2026-12-01',
      ctcMonthly: '18000',
      tdsRegime: 'NEW',
      tdsMonthlyOverride: '',
      pfApplicable: true,
    });
    assert.equal(error, undefined);
    assert.equal(payload.ctcMonthly, 18000);
    assert.equal(payload.tdsMonthlyOverride, 0);
    assert.equal(payload.tdsRegime, 'NEW');
  });

  it('16. PayrollPage Employee Salaries tab enriches rows with employeeCode and employeeName via transformRows', () => {
    const payrollSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/pages/PayrollPage.jsx'), 'utf8');
    const tabSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/components/HrResourceTab.jsx'), 'utf8');
    assert.ok(payrollSrc.includes('useGetEmployeesQuery'), 'PayrollPage should fetch employees directory');
    assert.ok(payrollSrc.includes('transformRows={enrichSalaryRows}'), 'Employee Salaries tab should enrich rows');
    assert.ok(payrollSrc.includes("id: 'employeeCode'"), 'Employee Salaries table should use employeeCode column');
    assert.ok(tabSrc.includes("typeof transformRows === 'function'"), 'HrResourceTab should support transformRows');
  });

  it('17. AttendanceCalendarView distinguishes Missing Punch In, Missing Punch Out, ongoing shifts, and completed pairs', () => {
    const missingOut = getMissingPunchInfo(
      { checkInTime: '2026-12-10T03:30:00Z', checkOutTime: null, isMissingPunch: true, status: 'PRESENT', shiftEndAt: '2026-12-10T12:30:00Z' },
      '2026-12-10',
      '2026-12-11',
      new Date('2026-12-11T05:00:00Z')
    );
    assert.equal(missingOut.isMissingPunch, true);
    assert.equal(missingOut.missingType, 'OUT');
    assert.equal(missingOut.warningLabel, 'Missing Punch Out');
    assert.equal(missingOut.shortBadge, 'MPO');
    assert.equal(missingOut.isOngoingShift, false);

    const ongoing = getMissingPunchInfo(
      { checkInTime: '2026-12-24T03:30:00Z', checkOutTime: null, isMissingPunch: true, status: 'PRESENT', shiftEndAt: '2026-12-24T12:30:00Z' },
      '2026-12-24',
      '2026-12-24',
      new Date('2026-12-24T06:00:00Z')
    );
    assert.equal(ongoing.isMissingPunch, true);
    assert.equal(ongoing.warningLabel, 'Missing Punch Out');
    assert.equal(ongoing.isOngoingShift, true);

    const missingIn = getMissingPunchInfo(
      { checkInTime: null, checkOutTime: '2026-12-10T12:00:00Z', isMissingPunch: true, status: 'PRESENT' },
      '2026-12-10',
      '2026-12-11'
    );
    assert.equal(missingIn.isMissingPunch, true);
    assert.equal(missingIn.missingType, 'IN');
    assert.equal(missingIn.warningLabel, 'Missing Punch In');
    assert.equal(missingIn.shortBadge, 'MPI');

    const completed = getMissingPunchInfo(
      { checkInTime: '2026-12-10T03:30:00Z', checkOutTime: '2026-12-10T12:00:00Z', isMissingPunch: false, status: 'HALF_DAY' },
      '2026-12-10',
      '2026-12-11'
    );
    assert.equal(completed.isMissingPunch, false);
    assert.ok(MISSING_PUNCH_CELL_META.badgeCls.includes('amber'));

    const calSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/components/AttendanceCalendarView.jsx'), 'utf8');
    assert.ok(calSrc.includes('getMissingPunchInfo'), 'AttendanceCalendarView should use getMissingPunchInfo');
    assert.ok(calSrc.includes('detailMissing.warningLabel'), 'AttendanceCalendarView should render Missing Punch In/Out warning');
  });

  it('18. PayrollPage wires provisional preview and UNRESOLVED_ATTENDANCE_PUNCHES finalization error banner', () => {
    const apiSrc = fs.readFileSync(resolveErp('ERP/src/api/hr/hr.api.js'), 'utf8');
    const payrollSrc = fs.readFileSync(resolveErp('ERP/src/features/hr/pages/PayrollPage.jsx'), 'utf8');
    assert.ok(apiSrc.includes('/api/hr/payroll-runs/${id}/preview'), 'hr.api.js should expose payroll preview endpoint');
    assert.ok(apiSrc.includes('useLazyPreviewPayrollRunQuery'), 'hr.api.js should export useLazyPreviewPayrollRunQuery');
    assert.ok(payrollSrc.includes('UNRESOLVED_ATTENDANCE_PUNCHES'), 'PayrollPage should handle unresolved attendance finalization errors');
    assert.ok(payrollSrc.includes('Provisional Payroll Preview'), 'PayrollPage should display provisional preview table');
  });
});
