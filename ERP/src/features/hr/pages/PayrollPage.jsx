import React, { useMemo, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Wallet, Send, BookOpen, RotateCcw, Lock, Calculator, CheckCircle2, Download, Eye, Mail, Plus, AlertTriangle } from 'lucide-react';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import PageHeader from '../../../components/common/PageHeader';
import ModuleTabs from '../../../components/module-tabs';
import HrResourceTab from '../components/HrResourceTab';
import HrStatusBadge from '../components/HrStatusBadge';
import HrWorkflowCell from '../components/HrWorkflowCell';
import { extractHrApiError } from '../components/HrCrudModal';
import useHrPermissions from '../hooks/useHrPermissions';
import useHrTabWorkflows from '../hooks/useHrTabWorkflows';
import {
  useGetPayrollRunsQuery, useLazyPreviewPayrollRunQuery, useCreatePayrollRunMutation, useUpdatePayrollRunMutation, useDeletePayrollRunMutation, useSubmitPayrollRunMutation, useCalculatePayrollRunMutation, useFinalizePayrollRunMutation,
  useGetPayrollItemsQuery, useCreatePayrollItemMutation, useUpdatePayrollItemMutation, useDeletePayrollItemMutation,
  useGetPayrollItemComponentsQuery, useCreatePayrollItemComponentMutation, useUpdatePayrollItemComponentMutation, useDeletePayrollItemComponentMutation,
  useGetPayrollAccountingPostingsQuery, useCreatePayrollAccountingPostingMutation, useUpdatePayrollAccountingPostingMutation, useDeletePayrollAccountingPostingMutation,
  usePostPayrollRunAccountingMutation, useReversePayrollAccountingPostingMutation,
  useGetPayslipsQuery, useCreatePayslipMutation, useUpdatePayslipMutation, useDeletePayslipMutation, useSendPayslipEmailMutation, downloadPayslipPdf,
  useGetStatutoryRulesQuery, useCreateStatutoryRuleMutation, useUpdateStatutoryRuleMutation, useDeleteStatutoryRuleMutation,
  useGetSalaryComponentsQuery, useCreateSalaryComponentMutation, useUpdateSalaryComponentMutation, useDeleteSalaryComponentMutation,
  useGetSalaryStructuresQuery, useCreateSalaryStructureMutation, useUpdateSalaryStructureMutation, useDeleteSalaryStructureMutation,
  useGetSalaryStructureComponentsQuery, useCreateSalaryStructureComponentMutation, useUpdateSalaryStructureComponentMutation, useDeleteSalaryStructureComponentMutation,
  useGetEmployeeSalariesQuery, useCreateEmployeeSalaryMutation, useUpdateEmployeeSalaryMutation, useDeleteEmployeeSalaryMutation,
  useGetEmployeesQuery,
} from '../../../api/hr';

const SUB_TABS = [
  { key: 'runs', label: 'Payroll Runs' },
  { key: 'items', label: 'Payroll Items' },
  { key: 'item-components', label: 'Item Components' },
  { key: 'postings', label: 'Accounting Postings' },
  { key: 'payslips', label: 'Payslips' },
  { key: 'statutory', label: 'Statutory Rules' },
  { key: 'components', label: 'Salary Components' },
  { key: 'structures', label: 'Salary Structures' },
  { key: 'structure-components', label: 'Structure Mapping' },
  { key: 'salaries', label: 'Employee Salaries' },
];

const TAB_CREATE_LABELS = {
  runs: 'New Payroll Run',
  items: 'New Payroll Item',
  'item-components': 'New Item Component',
  postings: 'New Accounting Posting',
  payslips: 'New Payslip',
  statutory: 'New Statutory Rule',
  components: 'New Salary Component',
  structures: 'New Salary Structure',
  'structure-components': 'New Structure Mapping',
  salaries: 'New Employee Salary',
};

export default function PayrollPage() {
  const { companyId } = useParams();
  const dispatch = useAppDispatch();
  const { payroll: perms, payslips: payslipPerms } = useHrPermissions();
  const automationsByTabKey = useHrTabWorkflows(companyId);
  const [activeTab, setActiveTab] = useState('runs');
  const [createTrigger, setCreateTrigger] = useState(0);

  const { data: employeesRes } = useGetEmployeesQuery(
    { companyId, page: 1, size: 500 },
    { skip: !companyId }
  );

  const employeeLookup = useMemo(() => {
    const raw = Array.isArray(employeesRes)
      ? employeesRes
      : Array.isArray(employeesRes?.data)
        ? employeesRes.data
        : Array.isArray(employeesRes?.content)
          ? employeesRes.content
          : [];
    const map = new Map();
    raw.forEach((emp) => {
      if (emp?.id) {
        map.set(String(emp.id), emp);
      }
    });
    return map;
  }, [employeesRes]);

  const enrichSalaryRows = useCallback((rows = []) => {
    return rows.map((row) => {
      const emp = row?.employeeId ? employeeLookup.get(String(row.employeeId)) : null;
      return {
        ...row,
        employeeCode: row.employeeCode || emp?.employeeCode || '',
        employeeName: row.employeeName || row.fullName || emp?.fullName || '',
      };
    });
  }, [employeeLookup]);

  const [submitRun] = useSubmitPayrollRunMutation();
  const [triggerPreviewRun] = useLazyPreviewPayrollRunQuery();
  const [calculateRun] = useCalculatePayrollRunMutation();
  const [finalizeRun] = useFinalizePayrollRunMutation();
  const [unresolvedPreview, setUnresolvedPreview] = useState(null);
  const [postRunAccounting] = usePostPayrollRunAccountingMutation();
  const [reversePosting] = useReversePayrollAccountingPostingMutation();
  const [sendPayslipEmail] = useSendPayslipEmailMutation();

  const formatMissingTypeLabel = (missingType) => {
    if (missingType === 'MISSING_IN') return 'Missing IN';
    if (missingType === 'MISSING_OUT') return 'Missing OUT';
    return 'Missing Punch';
  };

  const handlePreviewRun = async (row) => {
    try {
      const res = await triggerPreviewRun({ id: row.id, companyId }, false).unwrap();
      const preview = res?.data || res;
      const issues = preview?.unresolvedAttendance || [];
      setUnresolvedPreview({
        runId: row.id,
        periodLabel: `${row.payrollMonth}/${row.payrollYear}`,
        provisional: Boolean(preview?.provisional || issues.length > 0),
        issues,
        blockedMessage: null,
      });
      if (issues.length > 0) {
        dispatch(addAlert({
          type: 'warning',
          message: `Provisional preview (${row.payrollMonth}/${row.payrollYear}): ${issues.length} unresolved attendance record(s) require regularization before finalization.`,
        }));
      } else {
        dispatch(addAlert({
          type: 'success',
          message: `Payroll preview (${row.payrollMonth}/${row.payrollYear}): all attendance punches resolved and ready for finalization.`,
        }));
      }
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, 'Failed to preview payroll run.') }));
    }
  };

  const handleCalculateRun = async (row, refetch) => {
    try {
      const res = await calculateRun({ id: row.id, companyId }).unwrap();
      const updated = res?.data || res;
      const issues = updated?.unresolvedAttendance || [];
      if (updated?.provisional || issues.length > 0) {
        setUnresolvedPreview({
          runId: row.id,
          periodLabel: `${row.payrollMonth}/${row.payrollYear}`,
          provisional: true,
          issues,
          blockedMessage: null,
        });
        dispatch(addAlert({
          type: 'warning',
          message: `Provisional payroll calculated (v${updated?.calculationVersion ?? 1}, Net: ${updated?.totalNet ?? '-'}). ${issues.length} unresolved missing-punch record(s) were not counted as paid days and require regularization.`,
        }));
      } else {
        setUnresolvedPreview(null);
        dispatch(addAlert({
          type: 'success',
          message: `Payroll run calculated (v${updated?.calculationVersion ?? 1}, Net: ${updated?.totalNet ?? '-'}).`,
        }));
      }
      refetch?.();
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, 'Failed to calculate payroll run.') }));
    }
  };

  const handleFinalizeRun = async (row, refetch) => {
    try {
      await finalizeRun({ id: row.id, companyId }).unwrap();
      setUnresolvedPreview(null);
      dispatch(addAlert({ type: 'success', message: 'Payroll run finalized with SHA-256 snapshot hashes.' }));
      refetch?.();
    } catch (err) {
      const errData = err?.data?.data || err?.response?.data?.data;
      const errMsg = extractHrApiError(err, 'Failed to finalize payroll run.');
      if (errData?.code === 'UNRESOLVED_ATTENDANCE_PUNCHES' || Array.isArray(errData?.affectedRecords)) {
        setUnresolvedPreview({
          runId: row.id,
          periodLabel: `${row.payrollMonth}/${row.payrollYear}`,
          provisional: true,
          issues: errData?.affectedRecords || [],
          blockedMessage: errMsg,
        });
      }
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const handleDownloadPdf = async (row, inline = false) => {
    try {
      await downloadPayslipPdf({
        id: row.id,
        inline,
        companyId,
        fileName: `${row.payslipNumber || 'payslip-' + row.id}.pdf`,
      });
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, 'Failed to load payslip PDF.') }));
    }
  };

  const handleSendPayslipEmail = async (row, refetch) => {
    try {
      await sendPayslipEmail({ id: row.id, companyId }).unwrap();
      dispatch(addAlert({ type: 'success', message: 'Payslip email & HR_PAYSLIPS_READY notification queued.' }));
      refetch?.();
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, 'Failed to send payslip email.') }));
    }
  };

  const handleSubmitRun = async (row, refetch) => {
    try {
      await submitRun({ id: row.id, data: {}, companyId }).unwrap();
      dispatch(addAlert({ type: 'success', message: 'Payroll run submitted to approval workflow.' }));
      refetch?.();
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, 'Failed to submit payroll run.') }));
    }
  };

  const handlePostToAccounting = async (row, refetch) => {
    try {
      await postRunAccounting({ payrollRunId: row.id, currencyCode: 'INR', companyId }).unwrap();
      dispatch(addAlert({ type: 'success', message: 'Payroll accounting posting queued for Account service.' }));
      refetch?.();
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, 'Failed to queue accounting posting.') }));
    }
  };

  const handleReversePosting = async (row, refetch) => {
    try {
      await reversePosting({ id: row.id, reason: 'Reversed from HR Payroll Console', companyId }).unwrap();
      dispatch(addAlert({ type: 'success', message: 'Payroll accounting reversal queued.' }));
      refetch?.();
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, 'Failed to reverse accounting posting.') }));
    }
  };

  const activeCreateLabel = TAB_CREATE_LABELS[activeTab];

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-base)] dark:bg-[var(--color-bg-base)] animate-in fade-in">
      <PageHeader
        title="Payroll & Statutory"
        description="Manage payroll runs, items, GL accounting postings/reversals, payslips, statutory rules (PF/ESI/PT/TDS/LWF/Gratuity), and salary structures."
        icon={Wallet}
      >
        {activeCreateLabel && perms.canCreate && (
          <button
            type="button"
            onClick={() => setCreateTrigger((c) => c + 1)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={16} /> <span>{activeCreateLabel}</span>
          </button>
        )}
      </PageHeader>

      <ModuleTabs
        tabs={SUB_TABS}
        module="HR"
        activeTab={activeTab}
        onTabChange={(nextTab) => {
          setActiveTab(nextTab);
          setCreateTrigger(0);
        }}
      />

 <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        {activeTab === 'runs' && unresolvedPreview && unresolvedPreview.issues?.length > 0 && (
          <div className="mx-4 mt-3 p-3 rounded border border-amber-300 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/30 text-xs space-y-2 shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-semibold">
                    {unresolvedPreview.blockedMessage
                      ? unresolvedPreview.blockedMessage
                      : `Provisional Payroll Preview (${unresolvedPreview.periodLabel}) — Unresolved Attendance Punches (${unresolvedPreview.issues.length})`}
                  </p>
                  <p className="text-[11px] opacity-90">
                    Affected calculations are provisional. Regularize missing IN/OUT punches in Attendance before finalizing payroll.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUnresolvedPreview(null)}
                className="text-[11px] font-medium px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/40"
              >
                Dismiss
              </button>
            </div>
            <div className="overflow-x-auto max-h-40 border border-amber-200 dark:border-amber-800/50 rounded bg-[var(--color-surface)]">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-amber-100/60 dark:bg-amber-900/30 text-amber-900 dark:text-amber-200">
                  <tr>
                    <th className="px-2.5 py-1.5 font-semibold">Employee ID</th>
                    <th className="px-2.5 py-1.5 font-semibold">Employee Name</th>
                    <th className="px-2.5 py-1.5 font-semibold">Date</th>
                    <th className="px-2.5 py-1.5 font-semibold">Missing Punch</th>
                    <th className="px-2.5 py-1.5 font-semibold">Current Status</th>
                    <th className="px-2.5 py-1.5 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {unresolvedPreview.issues.map((issue, idx) => (
                    <tr key={`${issue.employeeId}-${issue.attendanceDate}-${idx}`}>
                      <td className="px-2.5 py-1.5 font-mono">{issue.employeeCode || String(issue.employeeId || '').slice(0, 8)}</td>
                      <td className="px-2.5 py-1.5 font-medium">{issue.employeeName || '-'}</td>
                      <td className="px-2.5 py-1.5 font-mono">{issue.attendanceDate}</td>
                      <td className="px-2.5 py-1.5 font-semibold text-amber-700 dark:text-amber-300">
                        {formatMissingTypeLabel(issue.missingType)}
                      </td>
                      <td className="px-2.5 py-1.5">{issue.currentStatus || '-'}</td>
                      <td className="px-2.5 py-1.5 text-rose-600 dark:text-rose-400 font-medium">
                        {issue.resolutionRequired ? 'Resolution required' : 'Resolved'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {activeTab === 'runs' && (
          <HrResourceTab
            title="Payroll Runs (Approved/Paid runs are read-only)"
            entityName="Payroll Run"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetPayrollRunsQuery}
            useCreateMutation={useCreatePayrollRunMutation}
            useUpdateMutation={useUpdatePayrollRunMutation}
            useDeleteMutation={useDeletePayrollRunMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            isRowLocked={(r) => r?.status === 'APPROVED' || r?.status === 'PAID'}
            extraRowActions={[
              {
                key: 'preview',
                label: 'Preview Attendance',
                icon: Eye,
                when: (r) => r?.status !== 'PAID' && r?.status !== 'CANCELLED',
                onClick: handlePreviewRun,
                tooltip: 'Preview Provisional Payroll & Unresolved Attendance',
                className: 'hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40',
              },
              {
                key: 'calculate',
                label: 'Calculate Payroll',
                icon: Calculator,
                when: (r) => perms.canCalculate && (r?.status === 'DRAFT' || r?.status === 'PROCESSING' || !r?.status),
                onClick: handleCalculateRun,
                tooltip: 'Calculate Earnings, Statutory Deductions & Net Pay',
                className: 'hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40',
              },
              {
                key: 'finalize',
                label: 'Finalize & Lock',
                icon: CheckCircle2,
                when: (r) => perms.canFinalize && r?.status !== 'APPROVED' && r?.status !== 'PAID' && r?.status !== 'CANCELLED',
                onClick: handleFinalizeRun,
                tooltip: 'Finalize Payroll Run & Generate Snapshot Hashes',
                className: 'hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
              },
              {
                key: 'submit',
                label: 'Submit to Workflow',
                icon: Send,
                when: (r) => perms.canSubmit && !r?.workflowTransactionId && r?.status !== 'APPROVED' && r?.status !== 'PAID',
                onClick: handleSubmitRun,
                tooltip: 'Submit Payroll Run for Workflow Approval',
                className: 'hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
              },
              {
                key: 'post-acct',
                label: 'Post to Accounting',
                icon: BookOpen,
                when: (r) => perms.canPostAccounting && (r?.status === 'APPROVED' || r?.status === 'PAID'),
                onClick: handlePostToAccounting,
                tooltip: 'Queue Payroll GL Journal Posting to Account Service',
                className: 'hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-primary-light)]',
              },
              {
                key: 'locked',
                label: 'Finalized (Read-Only)',
                icon: Lock,
                when: (r) => r?.status === 'APPROVED' || r?.status === 'PAID',
                onClick: () => dispatch(addAlert({ type: 'info', message: 'Finalized (APPROVED/PAID) payroll runs cannot be edited or deleted.' })),
                tooltip: 'Finalized payroll run is protected',
                className: 'text-zinc-400',
              },
            ]}
            columns={[
              { id: 'payrollMonth', label: 'Period', render: (v, r) => <span className="font-semibold text-xs">{v}/{r.payrollYear}</span> },
              { id: 'runType', label: 'Type' },
              { id: 'periodStart', label: 'Start' },
              { id: 'periodEnd', label: 'End' },
              { id: 'status', label: 'Status', render: (v) => <HrStatusBadge status={v || 'DRAFT'} /> },
              { id: 'workflowStatus', label: 'Workflow', render: (v) => <HrWorkflowCell workflowStatus={v} tabAutomation={automationsByTabKey.runs} /> },
            ]}
            fields={[
              { name: 'payrollMonth', label: 'Payroll Month (1-12)', type: 'number', required: true, defaultValue: new Date().getMonth() + 1 },
              { name: 'payrollYear', label: 'Payroll Year', type: 'number', required: true, defaultValue: new Date().getFullYear() },
              { name: 'runType', label: 'Run Type', defaultValue: 'REGULAR' },
              { name: 'runNumber', label: 'Run Number', type: 'number', defaultValue: 1 },
              { name: 'periodStart', label: 'Period Start', type: 'date', required: true },
              { name: 'periodEnd', label: 'Period End', type: 'date', required: true },
              { name: 'notes', label: 'Notes', type: 'textarea' },
            ]}
          />
        )}

        {activeTab === 'items' && (
          <HrResourceTab
            title="Payroll Items (Finalized items are read-only)"
            entityName="Payroll Item"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetPayrollItemsQuery}
            useCreateMutation={useCreatePayrollItemMutation}
            useUpdateMutation={useUpdatePayrollItemMutation}
            useDeleteMutation={useDeletePayrollItemMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            isRowLocked={(r) => Boolean(r?.finalizedAt)}
            columns={[
              { id: 'payrollRunId', label: 'Run ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'employeeId', label: 'Employee ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'workingDays', label: 'Work Days' },
              { id: 'presentDays', label: 'Present' },
              { id: 'lwpDays', label: 'LWP' },
              { id: 'paymentStatus', label: 'Payment', render: (v) => <HrStatusBadge status={v || 'PENDING'} /> },
              { id: 'finalizedAt', label: 'Locked', render: (v) => (v ? <HrStatusBadge status="APPROVED" label="FINALIZED" /> : 'Mutable') },
            ]}
            fields={[
              { name: 'payrollRunId', label: 'Payroll Run', type: 'entity-select', endpoint: '/api/hr/payroll-runs', required: true },
              { name: 'employeeId', label: 'Employee', type: 'entity-select', endpoint: '/api/hr/employees', required: true },
              { name: 'workingDays', label: 'Working Days', type: 'number', step: '0.5', defaultValue: 26 },
              { name: 'presentDays', label: 'Present Days', type: 'number', step: '0.5', defaultValue: 26 },
              { name: 'absentDays', label: 'Absent Days', type: 'number', step: '0.5', defaultValue: 0 },
              { name: 'paidLeaveDays', label: 'Paid Leave Days', type: 'number', step: '0.5', defaultValue: 0 },
              { name: 'lwpDays', label: 'LWP Days', type: 'number', step: '0.5', defaultValue: 0 },
              { name: 'overtimeHours', label: 'Overtime Hours', type: 'number', step: '0.5', defaultValue: 0 },
              { name: 'arrearsPay', label: 'Arrears Pay', type: 'number', step: '0.01', defaultValue: 0 },
              { name: 'otherDeductions', label: 'Other Deductions', type: 'number', step: '0.01', defaultValue: 0 },
              { name: 'isOnHold', label: 'On Hold', type: 'checkbox', defaultValue: false },
              { name: 'holdReason', label: 'Hold Reason' },
            ]}
          />
        )}

        {activeTab === 'item-components' && (
          <HrResourceTab
            title="Payroll Item Components"
            entityName="Item Component"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetPayrollItemComponentsQuery}
            useCreateMutation={useCreatePayrollItemComponentMutation}
            useUpdateMutation={useUpdatePayrollItemComponentMutation}
            useDeleteMutation={useDeletePayrollItemComponentMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            columns={[
              { id: 'componentCode', label: 'Code' },
              { id: 'componentName', label: 'Component' },
              { id: 'componentType', label: 'Type' },
              { id: 'amount', label: 'Amount' },
            ]}
            fields={[
              { name: 'payrollItemId', label: 'Payroll Item', type: 'entity-select', endpoint: '/api/hr/payroll-items', required: true },
              { name: 'salaryComponentId', label: 'Salary Component', type: 'entity-select', endpoint: '/api/hr/salary-components' },
              { name: 'componentCode', label: 'Component Code', required: true },
              { name: 'componentName', label: 'Component Name', required: true },
              { name: 'componentType', label: 'Type (EARNING / DEDUCTION)', required: true, defaultValue: 'EARNING' },
              { name: 'amount', label: 'Amount', type: 'number', step: '0.01', required: true },
            ]}
          />
        )}

        {activeTab === 'postings' && (
          <HrResourceTab
            title="Payroll Accounting Postings"
            entityName="Accounting Posting"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetPayrollAccountingPostingsQuery}
            useCreateMutation={useCreatePayrollAccountingPostingMutation}
            useUpdateMutation={useUpdatePayrollAccountingPostingMutation}
            useDeleteMutation={useDeletePayrollAccountingPostingMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            extraRowActions={[
              {
                key: 'reverse',
                label: 'Reverse Posting',
                icon: RotateCcw,
                when: (r) => perms.canPostAccounting && r?.postingType !== 'REVERSAL' && r?.syncStatus === 'SYNCED',
                onClick: handleReversePosting,
                tooltip: 'Create Reversal Journal Posting in Account Service',
                className: 'hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-primary-light)]',
              },
            ]}
            columns={[
              { id: 'postingType', label: 'Type', render: (v) => <HrStatusBadge status={v || 'ORIGINAL'} /> },
              { id: 'totalDebit', label: 'Total Debit' },
              { id: 'totalCredit', label: 'Total Credit' },
              { id: 'syncStatus', label: 'Sync Status', render: (v) => <HrStatusBadge status={v || 'PENDING'} /> },
              { id: 'voucherNumber', label: 'Voucher #' },
            ]}
            fields={[
              { name: 'payrollRunId', label: 'Payroll Run', type: 'entity-select', endpoint: '/api/hr/payroll-runs', required: true },
              { name: 'postingType', label: 'Posting Type (ORIGINAL / REVERSAL / ADJUSTMENT)', defaultValue: 'ORIGINAL' },
              { name: 'reversalOfPostingId', label: 'Reversal Of Posting', type: 'entity-select', endpoint: '/api/hr/accounting-postings' },
              { name: 'totalDebit', label: 'Total Debit', type: 'number', step: '0.01', required: true },
              { name: 'totalCredit', label: 'Total Credit', type: 'number', step: '0.01', required: true },
              { name: 'idempotencyKey', label: 'Idempotency Key', required: true },
            ]}
          />
        )}

        {activeTab === 'payslips' && (
          <HrResourceTab
            title="Payslips"
            entityName="Payslip"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetPayslipsQuery}
            useCreateMutation={useCreatePayslipMutation}
            useUpdateMutation={useUpdatePayslipMutation}
            useDeleteMutation={useDeletePayslipMutation}
            canCreate={payslipPerms.canCreate}
            canUpdate={payslipPerms.canUpdate}
            canDelete={payslipPerms.canDelete}
            extraRowActions={[
              {
                key: 'preview-pdf',
                label: 'Preview PDF',
                icon: Eye,
                when: () => payslipPerms.canRead,
                onClick: (row) => handleDownloadPdf(row, true),
                tooltip: 'Preview Payslip PDF',
                className: 'hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40',
              },
              {
                key: 'download-pdf',
                label: 'Download PDF',
                icon: Download,
                when: () => payslipPerms.canRead,
                onClick: (row) => handleDownloadPdf(row, false),
                tooltip: 'Download Payslip PDF',
                className: 'hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-primary-light)]',
              },
              {
                key: 'send-email',
                label: 'Send Email',
                icon: Mail,
                when: () => payslipPerms.canSendEmail,
                onClick: handleSendPayslipEmail,
                tooltip: 'Email Payslip & Trigger HR_PAYSLIPS_READY Notification',
                className: 'hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
              },
            ]}
            columns={[
              { id: 'payslipNumber', label: 'Payslip #', sortable: true },
              { id: 'employeeId', label: 'Employee ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'payrollMonth', label: 'Period', render: (v, r) => `${v}/${r.payrollYear}` },
              { id: 'emailedAt', label: 'Emailed At', render: (v) => (v ? <span className="text-xs text-emerald-600 dark:text-emerald-400">{String(v).slice(0, 16).replace('T', ' ')}</span> : '-') },
              { id: 'pdfStorageKey', label: 'PDF Key' },
            ]}
            fields={[
              { name: 'payrollItemId', label: 'Payroll Item', type: 'entity-select', endpoint: '/api/hr/payroll-items', required: true },
              { name: 'employeeId', label: 'Employee', type: 'entity-select', endpoint: '/api/hr/employees', required: true },
              { name: 'payslipNumber', label: 'Payslip Number', autoCodeEntity: 'PAYSLIP' },
              { name: 'payrollMonth', label: 'Month', type: 'number', required: true },
              { name: 'payrollYear', label: 'Year', type: 'number', required: true },
              { name: 'pdfStorageKey', label: 'PDF Storage Key', required: true },
            ]}
          />
        )}

        {activeTab === 'statutory' && (
          <HrResourceTab
            title="Statutory Rule Configs"
            entityName="Statutory Rule"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetStatutoryRulesQuery}
            useCreateMutation={useCreateStatutoryRuleMutation}
            useUpdateMutation={useUpdateStatutoryRuleMutation}
            useDeleteMutation={useDeleteStatutoryRuleMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            columns={[
              { id: 'ruleType', label: 'Rule Type', sortable: true },
              { id: 'stateCode', label: 'State' },
              { id: 'effectiveFrom', label: 'Effective From' },
              { id: 'effectiveTo', label: 'Effective To' },
              { id: 'isActive', label: 'Status', render: (v) => <HrStatusBadge status={v !== false ? 'ACTIVE' : 'INACTIVE'} /> },
            ]}
            fields={[
              {
                name: 'ruleType',
                label: 'Rule Type',
                type: 'select',
                required: true,
                options: [
                  { label: 'PF', value: 'PF' },
                  { label: 'ESI', value: 'ESI' },
                  { label: 'PT (Professional Tax)', value: 'PT' },
                  { label: 'TDS', value: 'TDS' },
                  { label: 'LWF', value: 'LWF' },
                  { label: 'Gratuity', value: 'GRATUITY' },
                ],
              },
              { name: 'stateCode', label: 'State Code', defaultValue: 'ALL' },
              { name: 'effectiveFrom', label: 'Effective From', type: 'date', required: true },
              { name: 'effectiveTo', label: 'Effective To', type: 'date' },
              { name: 'ruleConfigJson', label: 'Rule Config JSON', type: 'json', required: true, defaultValue: '{\n  "employeeRate": 12,\n  "employerRate": 12\n}' },
              { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
            ]}
          />
        )}

        {activeTab === 'components' && (
          <HrResourceTab
            title="Salary Components"
            entityName="Salary Component"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetSalaryComponentsQuery}
            useCreateMutation={useCreateSalaryComponentMutation}
            useUpdateMutation={useUpdateSalaryComponentMutation}
            useDeleteMutation={useDeleteSalaryComponentMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            columns={[
              { id: 'code', label: 'Code', sortable: true },
              { id: 'name', label: 'Component Name', sortable: true },
              { id: 'componentType', label: 'Type' },
              { id: 'isTaxable', label: 'Taxable', render: (v) => (v !== false ? 'Yes' : 'No') },
              { id: 'isProRata', label: 'Pro-Rata', render: (v) => (v !== false ? 'Yes' : 'No') },
              { id: 'isActive', label: 'Status', render: (v) => <HrStatusBadge status={v !== false ? 'ACTIVE' : 'INACTIVE'} /> },
            ]}
            fields={[
              { name: 'code', label: 'Code', autoCodeEntity: 'SALARY_COMPONENT' },
              { name: 'name', label: 'Name', required: true },
              {
                name: 'componentType',
                label: 'Component Type',
                type: 'select',
                required: true,
                defaultValue: 'EARNING',
                options: [
                  { label: 'Earning', value: 'EARNING' },
                  { label: 'Deduction', value: 'DEDUCTION' },
                  { label: 'Employer Contribution', value: 'EMPLOYER_CONTRIBUTION' },
                ],
              },
              { name: 'accountGlCodeId', label: 'Account GL Code', type: 'entity-select', endpoint: '/api/account/chart-of-accounts' },
              { name: 'isTaxable', label: 'Taxable', type: 'checkbox', defaultValue: true },
              { name: 'isProRata', label: 'Pro-Rata', type: 'checkbox', defaultValue: true },
              { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
            ]}
          />
        )}

        {activeTab === 'structures' && (
          <HrResourceTab
            title="Salary Structures"
            entityName="Salary Structure"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetSalaryStructuresQuery}
            useCreateMutation={useCreateSalaryStructureMutation}
            useUpdateMutation={useUpdateSalaryStructureMutation}
            useDeleteMutation={useDeleteSalaryStructureMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            columns={[
              { id: 'code', label: 'Code', sortable: true },
              { id: 'name', label: 'Structure Name', sortable: true },
              { id: 'overtimeMultiplier', label: 'OT Multiplier' },
              { id: 'isDefault', label: 'Default', render: (v) => (v ? 'Yes' : 'No') },
              { id: 'isActive', label: 'Status', render: (v) => <HrStatusBadge status={v !== false ? 'ACTIVE' : 'INACTIVE'} /> },
            ]}
            fields={[
              { name: 'code', label: 'Code', autoCodeEntity: 'SALARY_STRUCTURE' },
              { name: 'name', label: 'Name', required: true },
              { name: 'overtimeMultiplier', label: 'Overtime Multiplier', type: 'number', step: '0.1', defaultValue: 1.5 },
              { name: 'description', label: 'Description', type: 'textarea' },
              { name: 'isDefault', label: 'Default Structure', type: 'checkbox', defaultValue: false },
              { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
            ]}
          />
        )}

        {activeTab === 'structure-components' && (
          <HrResourceTab
            title="Salary Structure Components"
            entityName="Structure Component"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetSalaryStructureComponentsQuery}
            useCreateMutation={useCreateSalaryStructureComponentMutation}
            useUpdateMutation={useUpdateSalaryStructureComponentMutation}
            useDeleteMutation={useDeleteSalaryStructureComponentMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            columns={[
              { id: 'salaryStructureId', label: 'Structure ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'salaryComponentId', label: 'Component ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'calculationMode', label: 'Mode' },
              { id: 'percentage', label: '%' },
              { id: 'fixedAmount', label: 'Fixed Amount' },
              { id: 'sortOrder', label: 'Order' },
            ]}
            fields={[
              { name: 'salaryStructureId', label: 'Salary Structure', type: 'entity-select', endpoint: '/api/hr/salary-structures', required: true },
              { name: 'salaryComponentId', label: 'Salary Component', type: 'entity-select', endpoint: '/api/hr/salary-components', required: true },
              { name: 'calculationMode', label: 'Mode (PERCENT_OF_CTC / PERCENT_OF_BASIC / FIXED)', required: true, defaultValue: 'PERCENT_OF_CTC' },
              { name: 'percentage', label: 'Percentage', type: 'number', step: '0.01', min: 0, defaultValue: 0, emptyValue: 0 },
              { name: 'fixedAmount', label: 'Fixed Amount', type: 'number', step: '0.01', min: 0, defaultValue: 0, emptyValue: 0 },
              { name: 'sortOrder', label: 'Sort Order', type: 'number', defaultValue: 1 },
            ]}
          />
        )}

        {activeTab === 'salaries' && (
          <HrResourceTab
            title="Employee Salaries & Revisions"
            entityName="Employee Salary"
            companyId={companyId}
            createSignal={createTrigger}
            useListQuery={useGetEmployeeSalariesQuery}
            useCreateMutation={useCreateEmployeeSalaryMutation}
            useUpdateMutation={useUpdateEmployeeSalaryMutation}
            useDeleteMutation={useDeleteEmployeeSalaryMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            transformRows={enrichSalaryRows}
            searchPlaceholder="Search by employee code, name, or CTC..."
            columns={[
              {
                id: 'employeeCode',
                label: 'Employee Code',
                sortable: true,
                render: (v, r) => {
                  const code = v || r.employeeCode;
                  const name = r.employeeName || r.fullName;
                  return (
                    <div title={r.employeeId ? `Employee UUID: ${r.employeeId}` : undefined}>
                      <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {code || (r.employeeId ? String(r.employeeId).slice(0, 8) : '-')}
                      </span>
                      {name && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate max-w-[180px]">
                          {name}
                        </div>
                      )}
                    </div>
                  );
                },
              },
              { id: 'ctcMonthly', label: 'Monthly CTC' },
              { id: 'effectiveFrom', label: 'Effective From', sortable: true },
              { id: 'tdsRegime', label: 'TDS Regime' },
              { id: 'isCurrent', label: 'Current', render: (v) => <HrStatusBadge status={v !== false ? 'ACTIVE' : 'INACTIVE'} label={v !== false ? 'CURRENT' : 'HISTORICAL'} /> },
            ]}
            fields={[
              { name: 'employeeId', label: 'Employee', type: 'entity-select', endpoint: '/api/hr/employees', required: true },
              { name: 'salaryStructureId', label: 'Salary Structure', type: 'entity-select', endpoint: '/api/hr/salary-structures' },
              { name: 'effectiveFrom', label: 'Effective From', type: 'date', required: true },
              { name: 'effectiveTo', label: 'Effective To', type: 'date' },
              { name: 'ctcMonthly', label: 'Monthly CTC', type: 'number', step: '0.01', required: true },
              { name: 'tdsRegime', label: 'TDS Regime (NEW / OLD)', defaultValue: 'NEW' },
              { name: 'tdsMonthlyOverride', label: 'TDS Monthly Override', type: 'number', step: '0.01', min: 0, defaultValue: 0, emptyValue: 0 },
              { name: 'revisionReason', label: 'Revision Reason' },
              { name: 'pfApplicable', label: 'PF Applicable', type: 'checkbox', defaultValue: true },
              { name: 'esiApplicable', label: 'ESI Applicable', type: 'checkbox', defaultValue: false },
              { name: 'ptApplicable', label: 'PT Applicable', type: 'checkbox', defaultValue: true },
              { name: 'lwfApplicable', label: 'LWF Applicable', type: 'checkbox', defaultValue: false },
              { name: 'isCurrent', label: 'Current Salary', type: 'checkbox', defaultValue: true },
            ]}
          />
        )}
      </div>
    </div>
  );
}
