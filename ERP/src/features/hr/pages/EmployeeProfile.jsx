import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UserCheck, ArrowLeft, User, Phone, FileText, History } from 'lucide-react';
import PageHeader from '../../../components/common/PageHeader';
import ModuleTabs from '../../../components/module-tabs';
import { Button } from '../../../components/common';
import DetailsSection from '../../../components/common/DetailsSection';
import KeyValueGrid from '../../../components/common/KeyValueGrid';
import PageContainer from '../../../components/layout/PageContainer';
import HrResourceTab from '../components/HrResourceTab';
import HrStatusBadge from '../components/HrStatusBadge';
import { resolveAuditActor, resolveAuditTimestamp } from '../../../utils/auditDisplay';
import useHrPermissions from '../hooks/useHrPermissions';
import {
  useGetEmployeeByIdQuery,
  useGetEmployeeProfilesQuery, useCreateEmployeeProfileMutation, useUpdateEmployeeProfileMutation, useDeleteEmployeeProfileMutation,
  useGetEmergencyContactsQuery, useCreateEmergencyContactMutation, useUpdateEmergencyContactMutation, useDeleteEmergencyContactMutation,
  useGetEmployeeDocumentsQuery, useCreateEmployeeDocumentMutation, useUpdateEmployeeDocumentMutation, useDeleteEmployeeDocumentMutation,
  useGetEmploymentHistoriesQuery, useCreateEmploymentHistoryMutation, useUpdateEmploymentHistoryMutation, useDeleteEmploymentHistoryMutation,
} from '../../../api/hr';

const SUB_TABS = [
  { key: 'profiles', label: 'Personal Profiles', icon: User },
  { key: 'contacts', label: 'Emergency Contacts', icon: Phone },
  { key: 'documents', label: 'Documents', icon: FileText },
  { key: 'history', label: 'Employment History', icon: History },
];

export default function EmployeeProfile() {
  const { companyId, id } = useParams();
  const navigate = useNavigate();
  const { employees: perms } = useHrPermissions();
  const hrBase = companyId ? `/company/${companyId}/hr` : '/hr';
  const [activeTab, setActiveTab] = useState('profiles');

  const { data: empRes } = useGetEmployeeByIdQuery({ id, companyId }, { skip: !id });
  const employee = empRes?.data || empRes;

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg)] min-h-0">
      <PageHeader
        title={employee?.fullName ? `Employee: ${employee.fullName}` : 'Employee Profiles & Records'}
        description="View masked statutory details and manage personal profiles, emergency contacts, documents, and employment history."
        icon={UserCheck}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate(`${hrBase}/employees`)}>
            <ArrowLeft size={14} className="mr-1" /> Back to Directory
          </Button>
        }
      />

      <ModuleTabs tabs={SUB_TABS} module="HR" activeTab={activeTab} onTabChange={setActiveTab} />

      <PageContainer maxWidth="w-full" className="gap-0 flex-1 flex flex-col min-h-0">
        {employee && (
          <DetailsSection title="Employee Summary" icon={UserCheck}>
            <KeyValueGrid
              items={[
                { label: 'Employee Code', value: employee.employeeCode, mono: true },
                { label: 'Work Email', value: employee.workEmail },
                { label: 'PAN (Masked)', value: employee.panMasked, mono: true },
                { label: 'Bank A/C (Masked)', value: employee.bankAccountMasked, mono: true },
                { label: 'Status', value: <HrStatusBadge status={employee.status || 'ACTIVE'} /> },
                { label: 'Joining Date', value: employee.joiningDate },
                { label: 'Created By', value: resolveAuditActor(employee, 'created', 'System') },
                { label: 'Created At', value: resolveAuditTimestamp(employee, 'created', '—') },
                { label: 'Updated By', value: resolveAuditActor(employee, 'updated', 'System') },
                { label: 'Updated At', value: resolveAuditTimestamp(employee, 'updated', '—') },
              ]}
            />
          </DetailsSection>
        )}

        {activeTab === 'profiles' && (
          <HrResourceTab
            title="Employee Profiles"
            entityName="Profile"
            companyId={companyId}
            useListQuery={useGetEmployeeProfilesQuery}
            useCreateMutation={useCreateEmployeeProfileMutation}
            useUpdateMutation={useUpdateEmployeeProfileMutation}
            useDeleteMutation={useDeleteEmployeeProfileMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            columns={[
              { id: 'employeeId', label: 'Employee ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'personalEmail', label: 'Personal Email' },
              { id: 'dateOfBirth', label: 'DOB' },
              { id: 'gender', label: 'Gender' },
              { id: 'bloodGroup', label: 'Blood Group' },
              { id: 'nationality', label: 'Nationality' },
            ]}
            fields={[
              { name: 'employeeId', label: 'Employee', type: 'entity-select', endpoint: '/api/hr/employees', required: true, defaultValue: id || '' },
              { name: 'personalEmail', label: 'Personal Email', type: 'email' },
              { name: 'dateOfBirth', label: 'Date of Birth', type: 'date' },
              { name: 'gender', label: 'Gender' },
              { name: 'maritalStatus', label: 'Marital Status' },
              { name: 'bloodGroup', label: 'Blood Group' },
              { name: 'nationality', label: 'Nationality' },
            ]}
          />
        )}

        {activeTab === 'contacts' && (
          <HrResourceTab
            title="Emergency Contacts"
            entityName="Emergency Contact"
            companyId={companyId}
            useListQuery={useGetEmergencyContactsQuery}
            useCreateMutation={useCreateEmergencyContactMutation}
            useUpdateMutation={useUpdateEmergencyContactMutation}
            useDeleteMutation={useDeleteEmergencyContactMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            getRowLabel={(r) => r?.contactName}
            columns={[
              { id: 'employeeId', label: 'Employee ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'contactName', label: 'Contact Name', sortable: true },
              { id: 'relationship', label: 'Relationship' },
              { id: 'phone', label: 'Phone' },
              { id: 'isPrimary', label: 'Primary', render: (v) => (v ? 'Yes' : 'No') },
            ]}
            fields={[
              { name: 'employeeId', label: 'Employee', type: 'entity-select', endpoint: '/api/hr/employees', required: true, defaultValue: id || '' },
              { name: 'contactName', label: 'Contact Name', required: true },
              { name: 'relationship', label: 'Relationship', required: true },
              { name: 'phone', label: 'Phone', required: true },
              { name: 'alternatePhone', label: 'Alternate Phone' },
              { name: 'isPrimary', label: 'Primary Contact', type: 'checkbox', defaultValue: false },
            ]}
          />
        )}

        {activeTab === 'documents' && (
          <HrResourceTab
            title="Employee Documents"
            entityName="Document"
            companyId={companyId}
            useListQuery={useGetEmployeeDocumentsQuery}
            useCreateMutation={useCreateEmployeeDocumentMutation}
            useUpdateMutation={useUpdateEmployeeDocumentMutation}
            useDeleteMutation={useDeleteEmployeeDocumentMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            getRowLabel={(r) => r?.title || r?.fileName}
            columns={[
              { id: 'employeeId', label: 'Employee ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'documentType', label: 'Type' },
              { id: 'title', label: 'Title', sortable: true },
              { id: 'fileName', label: 'File Name' },
              { id: 'expiryDate', label: 'Expiry Date' },
            ]}
            fields={[
              { name: 'employeeId', label: 'Employee', type: 'entity-select', endpoint: '/api/hr/employees', required: true, defaultValue: id || '' },
              { name: 'documentType', label: 'Document Type', required: true },
              { name: 'title', label: 'Title', required: true },
              { name: 'fileName', label: 'File Name', required: true },
              { name: 'storageKey', label: 'Storage Key', required: true },
              { name: 'contentType', label: 'Content Type', defaultValue: 'application/pdf' },
              { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
              { name: 'notes', label: 'Notes', type: 'textarea' },
            ]}
          />
        )}

        {activeTab === 'history' && (
          <HrResourceTab
            title="Employment History"
            entityName="History Entry"
            companyId={companyId}
            useListQuery={useGetEmploymentHistoriesQuery}
            useCreateMutation={useCreateEmploymentHistoryMutation}
            useUpdateMutation={useUpdateEmploymentHistoryMutation}
            useDeleteMutation={useDeleteEmploymentHistoryMutation}
            canCreate={perms.canCreate}
            canUpdate={perms.canUpdate}
            canDelete={perms.canDelete}
            columns={[
              { id: 'employeeId', label: 'Employee ID', render: (v) => <span className="font-mono text-xs">{String(v || '').slice(0, 8)}</span> },
              { id: 'eventType', label: 'Event Type' },
              { id: 'effectiveDate', label: 'Effective Date' },
              { id: 'remarks', label: 'Remarks' },
            ]}
            fields={[
              { name: 'employeeId', label: 'Employee', type: 'entity-select', endpoint: '/api/hr/employees', required: true, defaultValue: id || '' },
              { name: 'eventType', label: 'Event Type', required: true, placeholder: 'PROMOTION / TRANSFER / CONFIRMATION' },
              { name: 'effectiveDate', label: 'Effective Date', type: 'date', required: true },
              { name: 'fromBranchId', label: 'From Branch', type: 'entity-select', endpoint: '/api/hr/branches' },
              { name: 'toBranchId', label: 'To Branch', type: 'entity-select', endpoint: '/api/hr/branches' },
              { name: 'fromDepartmentId', label: 'From Department', type: 'entity-select', endpoint: '/api/hr/departments' },
              { name: 'toDepartmentId', label: 'To Department', type: 'entity-select', endpoint: '/api/hr/departments' },
              { name: 'fromDesignationId', label: 'From Designation', type: 'entity-select', endpoint: '/api/hr/designations' },
              { name: 'toDesignationId', label: 'To Designation', type: 'entity-select', endpoint: '/api/hr/designations' },
              { name: 'remarks', label: 'Remarks', type: 'textarea' },
            ]}
          />
        )}
      </PageContainer>
    </div>
  );
}
