import { baseApi } from '../common/baseApi';
import apiClient from '../common/client';
import {
  buildGeoPayload,
  getBrowserGeoCoordinates,
  clearAutoCheckInSessionGuards,
  performSafeAutoCheckOut as performSafeAutoCheckOutBase,
} from './hrAutoAttendanceUtils.js';

export { getBrowserGeoCoordinates, clearAutoCheckInSessionGuards };

/**
 * Helper to generate standard Strapi-envelope CRUD endpoints for an hrms-service resource.
 * - List: GET /api/hr/{path}?page=1&size=10
 * - Get:  GET /api/hr/{path}/{id}
 * - Create: POST /api/hr/{path} with body { data }
 * - Update: PUT /api/hr/{path}/{id} with body { data }
 * - Delete: DELETE /api/hr/{path}/{id}
 */
function buildCrudEndpoints(builder, { plural, singular, path, tag, readOnly = false, createOnly = false }) {
  const companyHeader = (companyId) => (companyId ? { 'X-Company-Id': companyId } : undefined);

  const endpoints = {
    [`get${plural}`]: builder.query({
      query: (arg = {}) => {
        const opts = typeof arg === 'string' ? { companyId: arg } : (arg || {});
        const { companyId, page = 1, size = 10, ...rest } = opts;
        const cleanParams = { page: Number(page) > 0 ? Number(page) : 1, size: Number(size) || 10 };
        Object.entries(rest).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') cleanParams[k] = v;
        });
        return {
          url: `/api/hr/${path}`,
          params: cleanParams,
          headers: companyHeader(companyId),
        };
      },
      providesTags: [tag, 'HR'],
    }),

    [`get${singular}ById`]: builder.query({
      query: (arg) => {
        const id = typeof arg === 'object' && arg !== null ? arg.id : arg;
        const companyId = typeof arg === 'object' && arg !== null ? arg.companyId : undefined;
        return {
          url: `/api/hr/${path}/${id}`,
          headers: companyHeader(companyId),
        };
      },
      providesTags: (result, error, arg) => {
        const id = typeof arg === 'object' && arg !== null ? arg.id : arg;
        return [{ type: tag, id }, tag];
      },
    }),
  };

  if (!readOnly) {
    endpoints[`create${singular}`] = builder.mutation({
      query: (arg) => {
        const payload = arg?.data !== undefined ? arg.data : arg;
        const companyId = arg?.companyId;
        const headers = { ...(companyHeader(companyId) || {}) };
        if (arg?.idempotencyKey) {
          headers['Idempotency-Key'] = arg.idempotencyKey;
        }
        return {
          url: `/api/hr/${path}`,
          method: 'POST',
          data: { data: payload },
          headers: Object.keys(headers).length ? headers : undefined,
        };
      },
      invalidatesTags: [tag, 'HR'],
    });

    if (!createOnly) {
      endpoints[`update${singular}`] = builder.mutation({
        query: ({ id, data, companyId }) => ({
          url: `/api/hr/${path}/${id}`,
          method: 'PUT',
          data: { data },
          headers: companyHeader(companyId),
        }),
        invalidatesTags: (result, error, { id }) => [{ type: tag, id }, tag, 'HR'],
      });

      endpoints[`delete${singular}`] = builder.mutation({
        query: (arg) => {
          const id = typeof arg === 'object' && arg !== null ? arg.id : arg;
          const companyId = typeof arg === 'object' && arg !== null ? arg.companyId : undefined;
          return {
            url: `/api/hr/${path}/${id}`,
            method: 'DELETE',
            headers: companyHeader(companyId),
          };
        },
        invalidatesTags: [tag, 'HR'],
      });
    }
  }

  return endpoints;
}

const companyHeader = (companyId) => (companyId ? { 'X-Company-Id': companyId } : undefined);

export const hrApiSlice = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    // 1. Organization & Settings
    ...buildCrudEndpoints(builder, { plural: 'Branches', singular: 'Branch', path: 'branches', tag: 'HR_ORG' }),
    ...buildCrudEndpoints(builder, { plural: 'Departments', singular: 'Department', path: 'departments', tag: 'HR_ORG' }),
    ...buildCrudEndpoints(builder, { plural: 'Designations', singular: 'Designation', path: 'designations', tag: 'HR_ORG' }),
    ...buildCrudEndpoints(builder, { plural: 'Shifts', singular: 'Shift', path: 'shifts', tag: 'HR_ORG' }),

    getHrCompanySettings: builder.query({
      query: (arg) => {
        const companyId = typeof arg === 'object' && arg !== null ? arg.companyId : arg;
        return {
          url: '/api/hr/company-settings',
          headers: companyHeader(companyId),
        };
      },
      providesTags: ['HR_ORG', 'HR'],
    }),
    upsertHrCompanySettings: builder.mutation({
      query: ({ data, companyId }) => ({
        url: '/api/hr/company-settings',
        method: 'PUT',
        data: { data },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_ORG', 'HR'],
    }),
    assignPrimaryShift: builder.mutation({
      query: ({ shiftId, companyId }) => ({
        url: `/api/hr/company-settings/default-shift/${shiftId}`,
        method: 'PATCH',
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_ORG', 'HR'],
    }),

    // 2. Employees & ESS
    ...buildCrudEndpoints(builder, { plural: 'Employees', singular: 'Employee', path: 'employees', tag: 'HR_EMPLOYEES' }),
    ...buildCrudEndpoints(builder, { plural: 'EmployeeProfiles', singular: 'EmployeeProfile', path: 'employee-profiles', tag: 'HR_EMPLOYEES' }),
    ...buildCrudEndpoints(builder, { plural: 'EmergencyContacts', singular: 'EmergencyContact', path: 'emergency-contacts', tag: 'HR_EMPLOYEES' }),
    ...buildCrudEndpoints(builder, { plural: 'EmployeeDocuments', singular: 'EmployeeDocument', path: 'employee-documents', tag: 'HR_EMPLOYEES' }),
    ...buildCrudEndpoints(builder, { plural: 'EmploymentHistories', singular: 'EmploymentHistory', path: 'employment-history', tag: 'HR_EMPLOYEES' }),
    ...buildCrudEndpoints(builder, { plural: 'HrAnnouncements', singular: 'HrAnnouncement', path: 'announcements', tag: 'HR_ESS' }),
    ...buildCrudEndpoints(builder, { plural: 'HrRequests', singular: 'HrRequest', path: 'requests', tag: 'HR_ESS' }),

    submitHrRequest: builder.mutation({
      query: ({ id, data = {}, companyId }) => ({
        url: `/api/hr/requests/${id}/submit`,
        method: 'POST',
        data: { data },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_ESS', 'HR'],
    }),

    // 3. Attendance, Face & Biometric
    ...buildCrudEndpoints(builder, { plural: 'AttendanceRecords', singular: 'AttendanceRecord', path: 'attendance-records', tag: 'HR_ATTENDANCE' }),
    ...buildCrudEndpoints(builder, { plural: 'AttendancePunches', singular: 'AttendancePunch', path: 'attendance-punches', tag: 'HR_ATTENDANCE', createOnly: true }),
    ...buildCrudEndpoints(builder, { plural: 'AttendanceCorrections', singular: 'AttendanceCorrection', path: 'attendance-corrections', tag: 'HR_ATTENDANCE' }),
    ...buildCrudEndpoints(builder, { plural: 'FaceCameras', singular: 'FaceCamera', path: 'face-cameras', tag: 'HR_ATTENDANCE' }),
    ...buildCrudEndpoints(builder, { plural: 'FaceProfiles', singular: 'FaceProfile', path: 'face-profiles', tag: 'HR_ATTENDANCE' }),
    ...buildCrudEndpoints(builder, { plural: 'FaceVerificationLogs', singular: 'FaceVerificationLog', path: 'face-verification-logs', tag: 'HR_ATTENDANCE', createOnly: true }),
    ...buildCrudEndpoints(builder, { plural: 'BiometricDevices', singular: 'BiometricDevice', path: 'biometric-devices', tag: 'HR_ATTENDANCE' }),
    ...buildCrudEndpoints(builder, { plural: 'BiometricMappings', singular: 'BiometricMapping', path: 'biometric-mappings', tag: 'HR_ATTENDANCE' }),
    ...buildCrudEndpoints(builder, { plural: 'BiometricSyncHistories', singular: 'BiometricSyncHistory', path: 'biometric-sync-history', tag: 'HR_ATTENDANCE', createOnly: true }),
    ...buildCrudEndpoints(builder, { plural: 'BiometricDeviceLogs', singular: 'BiometricDeviceLog', path: 'biometric-device-logs', tag: 'HR_ATTENDANCE', createOnly: true }),

    submitAttendanceCorrection: builder.mutation({
      query: ({ id, data = {}, companyId }) => ({
        url: `/api/hr/attendance-corrections/${id}/submit`,
        method: 'POST',
        data: { data },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_ATTENDANCE', 'HR'],
    }),
    withdrawFaceConsent: builder.mutation({
      query: ({ id, reason, companyId }) => ({
        url: `/api/hr/face-profiles/${id}/withdraw-consent`,
        method: 'POST',
        data: { data: reason || 'Consent withdrawn by employee' },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_ATTENDANCE', 'HR'],
    }),

    // 4. Leave & Holidays
    ...buildCrudEndpoints(builder, { plural: 'LeavePolicies', singular: 'LeavePolicy', path: 'leave-policies', tag: 'HR_LEAVE' }),
    ...buildCrudEndpoints(builder, { plural: 'LeaveTypes', singular: 'LeaveType', path: 'leave-types', tag: 'HR_LEAVE' }),
    ...buildCrudEndpoints(builder, { plural: 'LeaveBalances', singular: 'LeaveBalance', path: 'leave-balances', tag: 'HR_LEAVE' }),
    ...buildCrudEndpoints(builder, { plural: 'LeaveLedgerEntries', singular: 'LeaveLedgerEntry', path: 'leave-ledger-entries', tag: 'HR_LEAVE', createOnly: true }),
    ...buildCrudEndpoints(builder, { plural: 'LeaveApplications', singular: 'LeaveApplication', path: 'leave-applications', tag: 'HR_LEAVE' }),
    ...buildCrudEndpoints(builder, { plural: 'Holidays', singular: 'Holiday', path: 'holidays', tag: 'HR_LEAVE' }),

    submitLeaveApplication: builder.mutation({
      query: ({ id, data = {}, companyId }) => ({
        url: `/api/hr/leave-applications/${id}/submit`,
        method: 'POST',
        data: { data },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_LEAVE', 'HR'],
    }),

    // 5. Payroll, Statutory, Loans/Advances, F&F & Payslips
    ...buildCrudEndpoints(builder, { plural: 'StatutoryRules', singular: 'StatutoryRule', path: 'statutory-rules', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'SalaryComponents', singular: 'SalaryComponent', path: 'salary-components', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'SalaryStructures', singular: 'SalaryStructure', path: 'salary-structures', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'SalaryStructureComponents', singular: 'SalaryStructureComponent', path: 'salary-structure-components', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'EmployeeSalaries', singular: 'EmployeeSalary', path: 'employee-salaries', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'EmployeeSalaryComponents', singular: 'EmployeeSalaryComponent', path: 'employee-salary-components', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'OvertimeRecords', singular: 'OvertimeRecord', path: 'overtime-records', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'SalaryAdvances', singular: 'SalaryAdvance', path: 'salary-advances', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'EmployeeLoans', singular: 'EmployeeLoan', path: 'employee-loans', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'LoanRepayments', singular: 'LoanRepayment', path: 'loan-repayments', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'PayrollArrears', singular: 'PayrollArrear', path: 'payroll-arrears', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'FnfSettlements', singular: 'FnfSettlement', path: 'fnf-settlements', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'PayrollRuns', singular: 'PayrollRun', path: 'payroll-runs', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'PayrollItems', singular: 'PayrollItem', path: 'payroll-items', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'PayrollItemComponents', singular: 'PayrollItemComponent', path: 'payroll-item-components', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'PayrollAccountingPostings', singular: 'PayrollAccountingPosting', path: 'accounting-postings', tag: 'HR_PAYROLL' }),
    ...buildCrudEndpoints(builder, { plural: 'Payslips', singular: 'Payslip', path: 'payslips', tag: 'HR_PAYROLL' }),

    submitSalaryAdvance: builder.mutation({
      query: ({ id, data = {}, companyId }) => ({
        url: `/api/hr/salary-advances/${id}/submit`,
        method: 'POST',
        data: { data },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_PAYROLL', 'HR'],
    }),
    submitPayrollRun: builder.mutation({
      query: ({ id, data = {}, companyId }) => ({
        url: `/api/hr/payroll-runs/${id}/submit`,
        method: 'POST',
        data: { data },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_PAYROLL', 'HR'],
    }),
    previewPayrollRun: builder.query({
      query: ({ id, companyId }) => ({
        url: `/api/hr/payroll-runs/${id}/preview`,
        headers: companyHeader(companyId),
      }),
      providesTags: ['HR_PAYROLL', 'HR_ATTENDANCE', 'HR'],
    }),
    calculatePayrollRun: builder.mutation({
      query: ({ id, companyId }) => ({
        url: `/api/hr/payroll-runs/${id}/calculate`,
        method: 'POST',
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_PAYROLL', 'HR'],
    }),
    finalizePayrollRun: builder.mutation({
      query: ({ id, companyId }) => ({
        url: `/api/hr/payroll-runs/${id}/finalize`,
        method: 'POST',
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_PAYROLL', 'HR'],
    }),
    rollupAttendance: builder.mutation({
      query: ({ employeeId, workDate, companyId }) => ({
        url: '/api/hr/attendance-records/rollup',
        method: 'POST',
        params: { employeeId, workDate },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_ATTENDANCE', 'HR'],
    }),
    sendPayslipEmail: builder.mutation({
      query: ({ id, companyId }) => ({
        url: `/api/hr/payslips/${id}/send-email`,
        method: 'POST',
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_PAYROLL', 'HR'],
    }),

    // Reports (/api/hr/reports/**)
    getHrAttendanceSummaryReport: builder.query({
      query: ({ fromDate, toDate, employeeId, departmentId, companyId } = {}) => ({
        url: '/api/hr/reports/attendance-summary',
        params: {
          ...(fromDate ? { fromDate } : {}),
          ...(toDate ? { toDate } : {}),
          ...(employeeId ? { employeeId } : {}),
          ...(departmentId ? { departmentId } : {}),
        },
        headers: companyHeader(companyId),
      }),
      providesTags: ['HR_ATTENDANCE', 'HR'],
    }),
    getHrLeaveRegisterReport: builder.query({
      query: ({ year, employeeId, leaveTypeId, companyId } = {}) => ({
        url: '/api/hr/reports/leave-register',
        params: {
          ...(year ? { year } : {}),
          ...(employeeId ? { employeeId } : {}),
          ...(leaveTypeId ? { leaveTypeId } : {}),
        },
        headers: companyHeader(companyId),
      }),
      providesTags: ['HR_LEAVE', 'HR'],
    }),
    getHrPayrollRegisterReport: builder.query({
      query: ({ month, year, payrollRunId, employeeId, companyId } = {}) => ({
        url: '/api/hr/reports/payroll-register',
        params: {
          ...(month ? { month } : {}),
          ...(year ? { year } : {}),
          ...(payrollRunId ? { payrollRunId } : {}),
          ...(employeeId ? { employeeId } : {}),
        },
        headers: companyHeader(companyId),
      }),
      providesTags: ['HR_PAYROLL', 'HR'],
    }),
    getHrStatutorySummaryReport: builder.query({
      query: ({ type = 'statutory', month, year, payrollRunId, companyId } = {}) => {
        const suffixMap = {
          statutory: 'statutory-summary',
          pf: 'pf-summary',
          esi: 'esi-summary',
          pt: 'pt-summary',
          tds: 'tds-summary',
        };
        const endpoint = suffixMap[String(type).toLowerCase()] || 'statutory-summary';
        return {
          url: `/api/hr/reports/${endpoint}`,
          params: {
            ...(month ? { month } : {}),
            ...(year ? { year } : {}),
            ...(payrollRunId ? { payrollRunId } : {}),
          },
          headers: companyHeader(companyId),
        };
      },
      providesTags: ['HR_PAYROLL', 'HR'],
    }),

    // Read-Only Audit Logs (/api/hr/audit-logs/**)
    getHrmsAuditLogs: builder.query({
      query: ({ page = 1, size = 10, moduleName, entityName, entityId, actionType, actorId, from, to, companyId } = {}) => ({
        url: '/api/hr/audit-logs',
        params: {
          page: Number(page) > 0 ? Number(page) : 1,
          size: Number(size) || 10,
          ...(moduleName ? { moduleName } : {}),
          ...(entityName ? { entityName } : {}),
          ...(entityId ? { entityId } : {}),
          ...(actionType ? { actionType } : {}),
          ...(actorId ? { actorId } : {}),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
        },
        headers: companyHeader(companyId),
      }),
      providesTags: ['HR'],
    }),
    getHrmsAuditLogById: builder.query({
      query: ({ id, companyId }) => ({
        url: `/api/hr/audit-logs/${id}`,
        headers: companyHeader(companyId),
      }),
      providesTags: (result, error, { id }) => [{ type: 'HR', id }],
    }),
    postPayrollRunAccounting: builder.mutation({
      query: ({ payrollRunId, currencyCode = 'INR', companyId }) => ({
        url: `/api/hr/accounting-postings/post-run/${payrollRunId}`,
        method: 'POST',
        params: { currencyCode },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_PAYROLL', 'HR'],
    }),
    reversePayrollAccountingPosting: builder.mutation({
      query: ({ id, reason, companyId }) => ({
        url: `/api/hr/accounting-postings/${id}/reverse`,
        method: 'POST',
        data: { data: reason || 'Manual reversal from ERP' },
        headers: companyHeader(companyId),
      }),
      invalidatesTags: ['HR_PAYROLL', 'HR'],
    }),

    // 6. Workforce Allocations
    ...buildCrudEndpoints(builder, { plural: 'WorkforceAllocations', singular: 'WorkforceAllocation', path: 'workforce-allocations', tag: 'HR_WORKFORCE' }),

    // Backward-compatible aliases for legacy imports
    getAttendance: builder.query({
      query: (arg = {}) => ({
        url: '/api/hr/attendance-records',
        params: { page: 1, size: 20 },
        headers: companyHeader(typeof arg === 'object' ? arg?.companyId : arg),
      }),
      providesTags: ['HR_ATTENDANCE', 'HR'],
    }),
    getLeaveRequests: builder.query({
      query: (arg = {}) => ({
        url: '/api/hr/leave-applications',
        params: { page: 1, size: 20 },
        headers: companyHeader(typeof arg === 'object' ? arg?.companyId : arg),
      }),
      providesTags: ['HR_LEAVE', 'HR'],
    }),
    getPayroll: builder.query({
      query: (arg = {}) => ({
        url: '/api/hr/payroll-runs',
        params: { page: 1, size: 20 },
        headers: companyHeader(typeof arg === 'object' ? arg?.companyId : arg),
      }),
      providesTags: ['HR_PAYROLL', 'HR'],
    }),

    previewHrCode: builder.query({
      query: ({ companyId, entityType, scopeHint } = {}) => ({
        url: '/api/hr/codes/preview',
        params: scopeHint ? { entityType, scopeHint } : { entityType },
        headers: companyHeader(companyId),
      }),
    }),
  }),
});

export const {
  usePreviewHrCodeQuery,
  useLazyPreviewHrCodeQuery,

  // Org & Settings
  useGetBranchesQuery, useGetBranchByIdQuery, useCreateBranchMutation, useUpdateBranchMutation, useDeleteBranchMutation,
  useGetDepartmentsQuery, useGetDepartmentByIdQuery, useCreateDepartmentMutation, useUpdateDepartmentMutation, useDeleteDepartmentMutation,
  useGetDesignationsQuery, useGetDesignationByIdQuery, useCreateDesignationMutation, useUpdateDesignationMutation, useDeleteDesignationMutation,
  useGetShiftsQuery, useGetShiftByIdQuery, useCreateShiftMutation, useUpdateShiftMutation, useDeleteShiftMutation,
  useGetHrCompanySettingsQuery, useUpsertHrCompanySettingsMutation, useAssignPrimaryShiftMutation,

  // Employees & ESS
  useGetEmployeesQuery, useGetEmployeeByIdQuery, useCreateEmployeeMutation, useUpdateEmployeeMutation, useDeleteEmployeeMutation,
  useGetEmployeeProfilesQuery, useGetEmployeeProfileByIdQuery, useCreateEmployeeProfileMutation, useUpdateEmployeeProfileMutation, useDeleteEmployeeProfileMutation,
  useGetEmergencyContactsQuery, useGetEmergencyContactByIdQuery, useCreateEmergencyContactMutation, useUpdateEmergencyContactMutation, useDeleteEmergencyContactMutation,
  useGetEmployeeDocumentsQuery, useGetEmployeeDocumentByIdQuery, useCreateEmployeeDocumentMutation, useUpdateEmployeeDocumentMutation, useDeleteEmployeeDocumentMutation,
  useGetEmploymentHistoriesQuery, useGetEmploymentHistoryByIdQuery, useCreateEmploymentHistoryMutation, useUpdateEmploymentHistoryMutation, useDeleteEmploymentHistoryMutation,
  useGetHrAnnouncementsQuery, useGetHrAnnouncementByIdQuery, useCreateHrAnnouncementMutation, useUpdateHrAnnouncementMutation, useDeleteHrAnnouncementMutation,
  useGetHrRequestsQuery, useGetHrRequestByIdQuery, useCreateHrRequestMutation, useUpdateHrRequestMutation, useDeleteHrRequestMutation, useSubmitHrRequestMutation,

  // Attendance, Face & Biometric
  useGetAttendanceRecordsQuery, useGetAttendanceRecordByIdQuery, useCreateAttendanceRecordMutation, useUpdateAttendanceRecordMutation, useDeleteAttendanceRecordMutation,
  useGetAttendancePunchesQuery, useGetAttendancePunchByIdQuery, useCreateAttendancePunchMutation,
  useGetAttendanceCorrectionsQuery, useGetAttendanceCorrectionByIdQuery, useCreateAttendanceCorrectionMutation, useUpdateAttendanceCorrectionMutation, useDeleteAttendanceCorrectionMutation, useSubmitAttendanceCorrectionMutation,
  useGetFaceCamerasQuery, useGetFaceCameraByIdQuery, useCreateFaceCameraMutation, useUpdateFaceCameraMutation, useDeleteFaceCameraMutation,
  useGetFaceProfilesQuery, useGetFaceProfileByIdQuery, useCreateFaceProfileMutation, useUpdateFaceProfileMutation, useDeleteFaceProfileMutation, useWithdrawFaceConsentMutation,
  useGetFaceVerificationLogsQuery, useGetFaceVerificationLogByIdQuery, useCreateFaceVerificationLogMutation,
  useGetBiometricDevicesQuery, useGetBiometricDeviceByIdQuery, useCreateBiometricDeviceMutation, useUpdateBiometricDeviceMutation, useDeleteBiometricDeviceMutation,
  useGetBiometricMappingsQuery, useGetBiometricMappingByIdQuery, useCreateBiometricMappingMutation, useUpdateBiometricMappingMutation, useDeleteBiometricMappingMutation,
  useGetBiometricSyncHistoriesQuery, useGetBiometricSyncHistoryByIdQuery, useCreateBiometricSyncHistoryMutation,
  useGetBiometricDeviceLogsQuery, useGetBiometricDeviceLogByIdQuery, useCreateBiometricDeviceLogMutation,

  // Leave & Holidays
  useGetLeavePoliciesQuery, useGetLeavePolicyByIdQuery, useCreateLeavePolicyMutation, useUpdateLeavePolicyMutation, useDeleteLeavePolicyMutation,
  useGetLeaveTypesQuery, useGetLeaveTypeByIdQuery, useCreateLeaveTypeMutation, useUpdateLeaveTypeMutation, useDeleteLeaveTypeMutation,
  useGetLeaveBalancesQuery, useGetLeaveBalanceByIdQuery, useCreateLeaveBalanceMutation, useUpdateLeaveBalanceMutation, useDeleteLeaveBalanceMutation,
  useGetLeaveLedgerEntriesQuery, useGetLeaveLedgerEntryByIdQuery, useCreateLeaveLedgerEntryMutation,
  useGetLeaveApplicationsQuery, useGetLeaveApplicationByIdQuery, useCreateLeaveApplicationMutation, useUpdateLeaveApplicationMutation, useDeleteLeaveApplicationMutation, useSubmitLeaveApplicationMutation,
  useGetHolidaysQuery, useGetHolidayByIdQuery, useCreateHolidayMutation, useUpdateHolidayMutation, useDeleteHolidayMutation,

  // Payroll, Statutory, Loans/Advances, F&F & Payslips
  useGetStatutoryRulesQuery, useGetStatutoryRuleByIdQuery, useCreateStatutoryRuleMutation, useUpdateStatutoryRuleMutation, useDeleteStatutoryRuleMutation,
  useGetSalaryComponentsQuery, useGetSalaryComponentByIdQuery, useCreateSalaryComponentMutation, useUpdateSalaryComponentMutation, useDeleteSalaryComponentMutation,
  useGetSalaryStructuresQuery, useGetSalaryStructureByIdQuery, useCreateSalaryStructureMutation, useUpdateSalaryStructureMutation, useDeleteSalaryStructureMutation,
  useGetSalaryStructureComponentsQuery, useGetSalaryStructureComponentByIdQuery, useCreateSalaryStructureComponentMutation, useUpdateSalaryStructureComponentMutation, useDeleteSalaryStructureComponentMutation,
  useGetEmployeeSalariesQuery, useGetEmployeeSalaryByIdQuery, useCreateEmployeeSalaryMutation, useUpdateEmployeeSalaryMutation, useDeleteEmployeeSalaryMutation,
  useGetEmployeeSalaryComponentsQuery, useGetEmployeeSalaryComponentByIdQuery, useCreateEmployeeSalaryComponentMutation, useUpdateEmployeeSalaryComponentMutation, useDeleteEmployeeSalaryComponentMutation,
  useGetOvertimeRecordsQuery, useGetOvertimeRecordByIdQuery, useCreateOvertimeRecordMutation, useUpdateOvertimeRecordMutation, useDeleteOvertimeRecordMutation,
  useGetSalaryAdvancesQuery, useGetSalaryAdvanceByIdQuery, useCreateSalaryAdvanceMutation, useUpdateSalaryAdvanceMutation, useDeleteSalaryAdvanceMutation, useSubmitSalaryAdvanceMutation,
  useGetEmployeeLoansQuery, useGetEmployeeLoanByIdQuery, useCreateEmployeeLoanMutation, useUpdateEmployeeLoanMutation, useDeleteEmployeeLoanMutation,
  useGetLoanRepaymentsQuery, useGetLoanRepaymentByIdQuery, useCreateLoanRepaymentMutation, useUpdateLoanRepaymentMutation, useDeleteLoanRepaymentMutation,
  useGetPayrollArrearsQuery, useGetPayrollArrearByIdQuery, useCreatePayrollArrearMutation, useUpdatePayrollArrearMutation, useDeletePayrollArrearMutation,
  useGetFnfSettlementsQuery, useGetFnfSettlementByIdQuery, useCreateFnfSettlementMutation, useUpdateFnfSettlementMutation, useDeleteFnfSettlementMutation,
  useGetPayrollRunsQuery, useGetPayrollRunByIdQuery, usePreviewPayrollRunQuery, useLazyPreviewPayrollRunQuery, useCreatePayrollRunMutation, useUpdatePayrollRunMutation, useDeletePayrollRunMutation, useSubmitPayrollRunMutation, useCalculatePayrollRunMutation, useFinalizePayrollRunMutation,
  useRollupAttendanceMutation,
  useGetPayrollItemsQuery, useGetPayrollItemByIdQuery, useCreatePayrollItemMutation, useUpdatePayrollItemMutation, useDeletePayrollItemMutation,
  useGetPayrollItemComponentsQuery, useGetPayrollItemComponentByIdQuery, useCreatePayrollItemComponentMutation, useUpdatePayrollItemComponentMutation, useDeletePayrollItemComponentMutation,
  useGetPayrollAccountingPostingsQuery, useGetPayrollAccountingPostingByIdQuery, useCreatePayrollAccountingPostingMutation, useUpdatePayrollAccountingPostingMutation, useDeletePayrollAccountingPostingMutation, usePostPayrollRunAccountingMutation, useReversePayrollAccountingPostingMutation,
  useGetPayslipsQuery, useGetPayslipByIdQuery, useCreatePayslipMutation, useUpdatePayslipMutation, useDeletePayslipMutation, useSendPayslipEmailMutation,
  useGetHrAttendanceSummaryReportQuery,
  useGetHrLeaveRegisterReportQuery,
  useGetHrPayrollRegisterReportQuery,
  useGetHrStatutorySummaryReportQuery,
  useGetHrmsAuditLogsQuery,
  useGetHrmsAuditLogByIdQuery,

  // Workforce
  useGetWorkforceAllocationsQuery, useGetWorkforceAllocationByIdQuery, useCreateWorkforceAllocationMutation, useUpdateWorkforceAllocationMutation, useDeleteWorkforceAllocationMutation,

  // Legacy aliases
  useGetAttendanceQuery,
  useGetLeaveRequestsQuery,
  useGetPayrollQuery,
} = hrApiSlice;

export async function downloadPayslipPdf({ id, inline = false, companyId, fileName }) {
  const response = await apiClient.get(`/api/hr/payslips/${id}/pdf`, {
    params: { inline },
    responseType: 'blob',
    headers: companyId ? { 'X-Company-Id': companyId } : undefined,
  });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  if (inline) {
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    return;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || `payslip-${id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 10000);
}

export async function triggerAutoCheckIn(companyId, coords = {}) {
  if (!companyId) return null;
  const response = await apiClient.post(
    '/api/hr/attendance/auto-checkin',
    { data: buildGeoPayload(coords) },
    { headers: { 'X-Company-Id': companyId } }
  );
  return response?.data?.data || response?.data || null;
}

export async function triggerAutoCheckOut(companyId, coords = {}) {
  if (!companyId) return null;
  const response = await apiClient.post(
    '/api/hr/attendance/auto-checkout',
    { data: buildGeoPayload(coords) },
    { headers: { 'X-Company-Id': companyId } }
  );
  return response?.data?.data || response?.data || null;
}

export async function performSafeAutoCheckOut(companyId, options = {}) {
  return performSafeAutoCheckOutBase(companyId, {
    checkOutFn: triggerAutoCheckOut,
    ...options,
  });
}
