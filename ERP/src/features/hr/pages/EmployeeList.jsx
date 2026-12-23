import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Users, Eye, Plus } from 'lucide-react';
import PageHeader from '../../../components/common/PageHeader';
import HrResourceTab from '../components/HrResourceTab';
import HrStatusBadge from '../components/HrStatusBadge';
import { applySsoUserAutoFill } from '../components/hrCrudUtils';
import useHrPermissions from '../hooks/useHrPermissions';
import {
  useGetEmployeesQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
  useGetBranchesQuery,
  useGetDepartmentsQuery,
  useGetDesignationsQuery,
  useGetShiftsQuery,
} from '../../../api/hr';
import { getUsers } from '../../../api/sso/user';

function extractList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.content)) return res.content;
  return [];
}

export default function EmployeeList() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const { employees: perms } = useHrPermissions();
  const hrBase = companyId ? `/company/${companyId}/hr` : '/hr';
  const [createTrigger, setCreateTrigger] = useState(0);

  const { data: branchesRes } = useGetBranchesQuery({ companyId, page: 1, size: 200 }, { skip: !companyId });
  const { data: departmentsRes } = useGetDepartmentsQuery({ companyId, page: 1, size: 200 }, { skip: !companyId });
  const { data: designationsRes } = useGetDesignationsQuery({ companyId, page: 1, size: 200 }, { skip: !companyId });
  const { data: shiftsRes } = useGetShiftsQuery({ companyId, page: 1, size: 200 }, { skip: !companyId });

  const branchOptions = useMemo(
    () => extractList(branchesRes).map((b) => ({ value: b.id, label: b.code ? `${b.code} — ${b.name}` : b.name })),
    [branchesRes]
  );
  const departmentOptions = useMemo(
    () => extractList(departmentsRes).map((d) => ({ value: d.id, label: d.code ? `${d.code} — ${d.name}` : d.name })),
    [departmentsRes]
  );
  const designationOptions = useMemo(
    () => extractList(designationsRes).map((d) => ({ value: d.id, label: d.code ? `${d.code} — ${d.title}` : d.title })),
    [designationsRes]
  );
  const shiftOptions = useMemo(
    () => extractList(shiftsRes).map((s) => ({ value: s.id, label: s.code ? `${s.code} — ${s.name}` : s.name })),
    [shiftsRes]
  );
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const resolveOptionLabel = (options, id, fallback) => {
    if (fallback) return fallback;
    if (!id) return '-';
    const found = options.find((opt) => String(opt.value) === String(id));
    return found?.label || String(id);
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
  };

  const renderExpandedEmployeeRow = (emp) => {
    const fullName = emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || '-';
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6 p-3 sm:p-4 bg-zinc-50/60 dark:bg-[#1D212C]/60 rounded-xl border border-zinc-200/60 dark:border-[#2A2F3D]/60">
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Name</span>
          <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE]">{fullName}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Employee Code</span>
          <p className="text-sm font-semibold font-mono text-zinc-900 dark:text-[#E6E8EE]">{emp.employeeCode || '-'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Status</span>
          <div>
            <HrStatusBadge status={emp.status || 'ACTIVE'} />
          </div>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Work Email</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5] truncate">{emp.workEmail || '-'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Phone</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{emp.phone || '-'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Employment Type</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{emp.employmentType || '-'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Joining Date</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{formatDate(emp.joiningDate)}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Department</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5] truncate">
            {resolveOptionLabel(departmentOptions, emp.departmentId, emp.departmentName)}
          </p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Designation</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5] truncate">
            {resolveOptionLabel(designationOptions, emp.designationId, emp.designationTitle || emp.designationName)}
          </p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Branch</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5] truncate">
            {resolveOptionLabel(branchOptions, emp.branchId, emp.branchName)}
          </p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">PAN (Masked)</span>
          <p className="text-sm font-medium font-mono text-zinc-700 dark:text-[#A0A6B5]">{emp.panMasked || '-'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Bank A/C (Masked)</span>
          <p className="text-sm font-medium font-mono text-zinc-700 dark:text-[#A0A6B5]">{emp.bankAccountMasked || '-'}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-base)] dark:bg-[var(--color-bg-base)] animate-in fade-in">
      <PageHeader
        title="Employee Directory"
        description="Manage employees, employment details, and masked statutory/bank records."
        icon={Users}
      >
        {perms.canCreate && (
          <button
            type="button"
            onClick={() => setCreateTrigger((c) => c + 1)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={16} /> <span>New Employee</span>
          </button>
        )}
      </PageHeader>

 <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <HrResourceTab
          title="Employees"
          entityName="Employee"
          companyId={companyId}
          createSignal={createTrigger}
          useListQuery={useGetEmployeesQuery}
          useCreateMutation={useCreateEmployeeMutation}
          useUpdateMutation={useUpdateEmployeeMutation}
          useDeleteMutation={useDeleteEmployeeMutation}
          canCreate={perms.canCreate}
          canUpdate={perms.canUpdate}
          canDelete={perms.canDelete}
          getRowLabel={(r) => r?.fullName || r?.employeeCode || r?.id}
          searchPlaceholder="Search by code, name, email..."
          renderExpandedRow={renderExpandedEmployeeRow}
          extraRowActions={[
            {
              key: 'profile',
              label: 'View Profile',
              icon: Eye,
              onClick: (row) => navigate(`${hrBase}/employees/${row.id}`),
              tooltip: 'Open Employee Profile, Contacts, Documents & History',
              className: 'hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40',
            },
          ]}
          columns={[
            { id: 'employeeCode', label: 'Code', sortable: true, render: (v) => <span className="font-mono text-xs font-semibold">{v || '-'}</span> },
            {
              id: 'fullName',
              label: 'Employee',
              sortable: true,
              render: (v, row) => (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`${hrBase}/employees/${row.id}`);
                  }}
                  className="text-left hover:text-[var(--color-primary)] hover:underline font-semibold text-xs text-zinc-900 dark:text-[#E6E8EE] cursor-pointer"
                >
                  {v || `${row.firstName || ''} ${row.lastName || ''}`.trim()}
                  {row.workEmail && <div className="text-[11px] font-normal text-zinc-500">{row.workEmail}</div>}
                </button>
              ),
            },
            { id: 'employmentType', label: 'Type' },
            { id: 'panMasked', label: 'PAN (Masked)', render: (v) => <span className="font-mono text-xs">{v || '-'}</span> },
            { id: 'bankAccountMasked', label: 'Bank A/C (Masked)', render: (v) => <span className="font-mono text-xs">{v || '-'}</span> },
            { id: 'status', label: 'Status', render: (v) => <HrStatusBadge status={v || 'ACTIVE'} /> },
          ]}
          fields={[
            { name: 'employeeCode', label: 'Employee Code', autoCodeEntity: 'EMPLOYEE' },
            { name: 'firstName', label: 'First Name', required: true },
            { name: 'lastName', label: 'Last Name' },
            { name: 'workEmail', label: 'Work Email', type: 'email', required: true },
            { name: 'phone', label: 'Phone' },
            {
              name: 'employmentType',
              label: 'Employment Type',
              type: 'select',
              defaultValue: 'FULL_TIME',
              options: [
                { label: 'Full Time', value: 'FULL_TIME' },
                { label: 'Part Time', value: 'PART_TIME' },
                { label: 'Contract', value: 'CONTRACT' },
                { label: 'Intern', value: 'INTERN' },
              ],
            },
            {
              name: 'status',
              label: 'Status',
              type: 'select',
              defaultValue: 'ACTIVE',
              options: [
                { label: 'Active', value: 'ACTIVE' },
                { label: 'On Probation', value: 'PROBATION' },
                { label: 'Resigned', value: 'RESIGNED' },
                { label: 'Terminated', value: 'TERMINATED' },
                { label: 'Inactive', value: 'INACTIVE' },
              ],
            },
            { name: 'joiningDate', label: 'Joining Date', type: 'date', required: true, defaultValue: todayIso },
            { name: 'branchId', label: 'Branch', type: 'select', options: branchOptions },
            { name: 'departmentId', label: 'Department', type: 'select', options: departmentOptions },
            { name: 'designationId', label: 'Designation', type: 'select', options: designationOptions },
            { name: 'defaultShiftId', label: 'Default Shift', type: 'select', options: shiftOptions },
            {
              name: 'reportingManagerId',
              label: 'Reporting Manager',
              optionalLabel: 'Optional',
              type: 'entity-select',
              endpoint: '/api/hr/employees',
              excludeSelf: true,
              placeholder: 'Select reporting manager (optional)...',
            },
            {
              name: 'authUserId',
              label: 'SSO Login User',
              optionalLabel: 'Optional',
              type: 'entity-select',
              fetchOptions: companyId ? () => getUsers(companyId, { page: 0, pageSize: 200 }) : undefined,
              mapOption: (u) => ({
                value: u.id,
                label: u.fullName || u.username || u.email || u.id,
                sublabel: [u.email || u.username, u.empId ? `EMP: ${u.empId}` : null].filter(Boolean).join(' · '),
                searchText: `${u.fullName || ''} ${u.username || ''} ${u.email || ''} ${u.empId || ''}`,
                raw: u,
              }),
              onSelectOption: ({ option, formData, autoFilled }) =>
                applySsoUserAutoFill(formData, autoFilled, option?.raw || null),
              placeholder: 'Link to SSO login account (optional)...',
              helperText: 'Auto-fills name & work email; required for login auto check-in, ESS, and payslips.',
            },
            { name: 'pan', label: 'PAN (Encrypted on save)', helperText: 'Stored encrypted; only masked tail is displayed.' },
            { name: 'bankName', label: 'Bank Name' },
            { name: 'bankAccount', label: 'Bank Account (Encrypted on save)', helperText: 'Stored encrypted; only masked tail is displayed.' },
            { name: 'bankIfsc', label: 'Bank IFSC' },
            { name: 'uanNumber', label: 'UAN Number' },
            { name: 'esicNumber', label: 'ESIC Number' },
            { name: 'geofenceExempt', label: 'Geofence Exempt (Remote / Field Staff)', type: 'checkbox', defaultValue: false },
          ]}
        />
      </div>
    </div>
  );
}
