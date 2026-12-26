import React, { useState, useMemo, useCallback } from "react";
import useListQuery from '../../../hooks/useListQuery';
import { extractPaginationMeta } from '../../../utils/paginationHelper';
import SearchInput from '../../../components/common/SearchInput';
import {
  Building2,
  PlusCircle,
  Trash2,
  ShieldAlert,
  CheckCircle,
  XCircle,
  Users,
  Eye,
  AlertCircle,
  Edit,
  Mail,
  Phone,
  Globe,
  MapPin,
  FileText,
  ExternalLink
} from "lucide-react";
import { useAppDispatch } from "../../../app/hooks";
import { addAlert } from "../../notifications/notificationSlice";
import { setSelectedCompany } from "../../company-management/companySlice";
import { useNavigate, useLocation } from "react-router-dom";
import { useRBAC } from '../../../utils/rbac';
import { 
  useGetCompaniesQuery, 
  useCreateCompanyMutation, 
  useUpdateCompanyStatusMutation, 
  useDeleteCompanyMutation,
  useUpdateCompanyMutation,
  useGetModulesQuery,
  useGetCompanyModulesQuery,
  useCreateCompanyModuleMutation,
  useDeleteCompanyModuleMutation
} from '../../../api/sso';

import useApiFilters from '../../../hooks/useApiFilters';
import FILTER_CONFIGS from '../../../constants/filterConfigs';
import PageHeader from '../../../components/common/PageHeader';
import DataTable, { DataTableStatusBadge } from '../../../components/data-table';
import CompanyCreateEditModal from '../components/CompanyCreateEditModal';
import CompanyAssignModulesModal from '../components/CompanyAssignModulesModal';
import ConfirmModal from '../../../components/common/ConfirmModal';

export default function CompanyList() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin, isOwner, canDelete } = useRBAC();
  const isOwnerPortal = location.pathname.startsWith('/owner') || (isOwner && !isSuperAdmin);

  const [visibleColumns, setVisibleColumns] = useState(['code', 'name', 'contact', 'domain', 'taxInfo', 'city', 'active']);
  const { 
    apiParams, 
    paginationProps, 
    sortBy, 
    setSortBy, 
    sortOrder, 
    setSortOrder, 
    filters, 
    setFilter, 
    removeFilter, 
    resetFilters, 
    page, 
    pageSize, 
    searchTerm, 
    setSearchTerm, 
    handleColumnSort 
  } = useApiFilters(FILTER_CONFIGS.companies, { defaultPageSize: 10, defaultSortBy: 'name-asc' });

  const statusFilter = filters.status || "All";

  const [showModal, setShowModal] = useState(false);
  const [assignTenant, setAssignTenant] = useState(null);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);

  const queryParams = { 
    ...apiParams
  };
  
  if (statusFilter === "Active") queryParams.active = true;
  if (statusFilter === "Suspended") queryParams.active = false;

  const { data: companiesData, isLoading, isFetching, refetch } = useGetCompaniesQuery(queryParams);
  const tenants = Array.isArray(companiesData) ? companiesData : (companiesData?.companies || companiesData?.content || []);
  const { totalElements, totalPages } = extractPaginationMeta(companiesData, tenants.length, apiParams.size || 10);

  const [createCompany] = useCreateCompanyMutation();
  const [updateCompany] = useUpdateCompanyMutation();
  const [updateCompanyStatus] = useUpdateCompanyStatusMutation();
  const [deleteCompany] = useDeleteCompanyMutation();

  const { data: modulesData, isLoading: modulesLoading } = useGetModulesQuery(
    { page: 0, pageSize: 1000 },
    { skip: !assignTenant && !showModal }
  );
  const { data: companyModulesData, isLoading: companyModulesLoading } = useGetCompanyModulesQuery(
    { page: 1, pageSize: 5000 },
    { skip: !assignTenant }
  );
  const [createCompanyModule] = useCreateCompanyModuleMutation();
  const [deleteCompanyModule] = useDeleteCompanyModuleMutation();
  
  // Form State
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [domain, setDomain] = useState("");
  const [legalName, setLegalName] = useState("");
  const [companyType, setCompanyType] = useState("");
  const [gst, setGst] = useState("");
  const [pan, setPan] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [logo, setLogo] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [baseCurrency, setBaseCurrency] = useState("INR");
  const [status, setStatus] = useState("Active");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const resetForm = useCallback(() => {
    setFormError("");
    setEditingId(null);
    setName("");
    setCode("");
    setDomain("");
    setLegalName("");
    setCompanyType("");
    setGst("");
    setPan("");
    setEmail("");
    setPhone("");
    setWebsite("");
    setAddress("");
    setAddressLine2("");
    setCity("");
    setState("");
    setCountry("");
    setPostalCode("");
    setLogo("");
    setModuleId("");
    setBaseCurrency("INR");
    setStatus("Active");
  }, []);

  const handleOpenCreate = useCallback((prefillData = null) => {
    resetForm();
    setFormError("");
    if (prefillData && prefillData.name) {
      setName(prefillData.name);
    }
    setShowModal(true);
  }, [resetForm]);

  const handleOpenEdit = useCallback((tenant) => {
    setFormError("");
    setEditingId(tenant.id);
    setName(tenant.name || "");
    setCode(tenant.code || "");
    setDomain(tenant.domain || "");
    setLegalName(tenant.legalName || "");
    setCompanyType(tenant.companyType || "");
    setGst(tenant.gstin || "");
    setPan(tenant.pan || "");
    setEmail(tenant.email || "");
    setPhone(tenant.phone || "");
    setWebsite(tenant.website || "");
    setAddress(tenant.address || "");
    setAddressLine2(tenant.addressLine2 || "");
    setCity(tenant.city || "");
    setState(tenant.state || "");
    setCountry(tenant.country || "");
    setPostalCode(tenant.postalCode || "");
    setLogo(tenant.logoUrl || tenant.logo || "");
    setModuleId(tenant.modulesid || "");
    setBaseCurrency(tenant.baseCurrency || "INR");
    setStatus(tenant.active ? "Active" : "Inactive");
    setShowModal(true);
  }, []);

  const handleToggle = useCallback(async (id, currentStatus) => {
    try {
      await updateCompanyStatus({ id, active: !currentStatus }).unwrap();
      dispatch(addAlert({ type: "success", message: "Company status updated" }));
      refetch();
    } catch (error) {
      dispatch(addAlert({ type: "error", message: "Failed to update company status" }));
    }
  }, [updateCompanyStatus, dispatch, refetch]);

  const handleSave = useCallback(async (e) => {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }
    setFormError("");

    if (!name?.trim() || !code?.trim() || !domain?.trim()) {
      const msg = "Please complete all required fields (Company Code, Company Name, Domain)";
      setFormError(msg);
      dispatch(addAlert({ type: "warning", message: msg }));
      return;
    }
    
    if (email && email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const msg = "Please enter a valid email address";
      setFormError(msg);
      dispatch(addAlert({ type: "warning", message: msg }));
      return;
    }

    const cleanPhone = phone ? phone.replace(/\D/g, "") : "";
    if (phone && phone.trim()) {
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        const msg = "Phone number must contain 10 to 15 digits (e.g. 9876543210 or +91 98765 43210)";
        setFormError(msg);
        dispatch(addAlert({ type: "warning", message: msg }));
        return;
      }
    }

    if (gst && gst.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst.trim().toUpperCase())) {
      const msg = "Please enter a valid 15-character GSTIN (e.g. 07ABCDE1234F1Z5)";
      setFormError(msg);
      dispatch(addAlert({ type: "warning", message: msg }));
      return;
    }
    
    if (pan && pan.trim() && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.trim().toUpperCase())) {
      const msg = "Please enter a valid PAN (e.g. ABCDE1234F)";
      setFormError(msg);
      dispatch(addAlert({ type: "warning", message: msg }));
      return;
    }

    if (website && website.trim()) {
      try {
        const urlToTest = website.startsWith("http://") || website.startsWith("https://")
          ? website.trim()
          : `https://${website.trim()}`;
        new URL(urlToTest);
      } catch {
        const msg = "Please enter a valid website URL (e.g. https://www.markenterprises.com)";
        setFormError(msg);
        dispatch(addAlert({ type: "warning", message: msg }));
        return;
      }
    }

    const cleanDomain = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim().toLowerCase();

    setIsSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        domain: cleanDomain,
        legalName: legalName ? legalName.trim() : undefined,
        companyType: companyType || undefined,
        gstin: gst && gst.trim() ? gst.trim().toUpperCase() : undefined,
        pan: pan && pan.trim() ? pan.trim().toUpperCase() : undefined,
        email: email ? email.trim() : undefined,
        phone: cleanPhone || undefined,
        website: website ? website.trim() : undefined,
        address: address ? address.trim() : undefined,
        addressLine2: addressLine2 ? addressLine2.trim() : undefined,
        city: city ? city.trim() : undefined,
        state: state ? state.trim() : undefined,
        country: country ? country.trim() : undefined,
        postalCode: postalCode ? postalCode.trim() : undefined,
        logo: logo || undefined,
        modulesid: moduleId || undefined,
        baseCurrency: baseCurrency || "INR",
        active: status === "Active"
      };
        
      if (editingId) {
        await updateCompany({ id: editingId, ...payload }).unwrap();
        dispatch(addAlert({ type: "success", message: `Company "${name}" updated successfully` }));
      } else {
        await createCompany(payload).unwrap();
        dispatch(addAlert({ type: "success", message: `Company "${name}" created successfully` }));
      }
      
      setShowModal(false);
      resetForm();
      refetch();
    } catch (error) {
      const errMessage = error?.data?.message || error?.message || "Failed to save company";
      setFormError(errMessage);
      dispatch(addAlert({ type: "error", message: errMessage }));
    } finally {
      setIsSubmitting(false);
    }
  }, [
    name, code, domain, email, phone, gst, pan, website, legalName, companyType,
    address, addressLine2, city, state, country, postalCode, logo, moduleId, baseCurrency, status,
    editingId, updateCompany, createCompany, dispatch, resetForm, refetch
  ]);

  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null, name: '', loading: false });

  const handleOpenDelete = (id, name) => {
    setDeleteConfirm({ open: true, id, name, loading: false });
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm.id || deleteConfirm.loading) return;
    const deletedId = deleteConfirm.id;
    setDeleteConfirm(prev => ({ ...prev, loading: true }));
    try {
      const res = await deleteCompany(deletedId).unwrap();
      if (res?.success === false || res?.data?.deleted === false) {
        throw new Error(res?.message || "Company deletion was not confirmed by server");
      }
      const refetched = await refetch();
      const refetchedItems = Array.isArray(refetched?.data)
        ? refetched.data
        : (refetched?.data?.companies || refetched?.data?.content || []);
      if (refetched?.data && refetchedItems.some((c) => c.id === deletedId)) {
        throw new Error("Company still appears in list after deletion");
      }
      dispatch(
        addAlert({
          type: "success",
          message: `Company deleted permanently.`,
        })
      );
      setDeleteConfirm({ open: false, id: null, name: '', loading: false });
    } catch (error) {
      dispatch(addAlert({ type: "error", message: error?.data?.message || error?.message || "Failed to delete company" }));
      setDeleteConfirm(prev => ({ ...prev, loading: false }));
    }
  };

  const handleCancelDelete = () => {
    if (!deleteConfirm.loading) {
      setDeleteConfirm({ open: false, id: null, name: '', loading: false });
    }
  };

  const handleToggleAssign = useCallback(async (m, isAssigned, assignedCompanyModule) => {
    try {
      if (isAssigned) {
        await deleteCompanyModule(assignedCompanyModule.id).unwrap();
        dispatch(addAlert({ type: "success", message: `Removed ${m.name} from ${assignTenant.name}` }));
      } else {
        await createCompanyModule({
          company: assignTenant.id,
          module: m.moduleId || m.id
        }).unwrap();
        dispatch(addAlert({ type: "success", message: `Assigned ${m.name} to ${assignTenant.name}` }));
      }
    } catch (error) {
      dispatch(addAlert({ type: "error", message: "Failed to update module assignment" }));
    }
  }, [deleteCompanyModule, createCompanyModule, assignTenant, dispatch]);

  const handleReset = () => {
    resetFilters();
    setSearchTerm('');
    setSelectedRows([]);
  };

  // DataTable Columns
  const columns = useMemo(() => [
    {
      id: 'code',
      label: 'Code',
      sortable: true,
      render: (val, row) => (
        <button type="button" 
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 font-mono text-xs bg-zinc-100 hover:bg-zinc-200 px-2 py-1 rounded text-zinc-700 font-medium cursor-pointer transition-colors"
          onClick={() => {
            dispatch(setSelectedCompany(row));
            navigate(`/company/${row.id}/dashboard`);
          }}
          title="Open Company Workspace"
        >
          {row.code || '-'}
        </button>
      )
    },
    {
      id: 'name',
      label: 'Company Name',
      sortable: true,
      render: (val, row) => (
        <button type="button" 
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 font-semibold text-zinc-900 cursor-pointer hover:text-zinc-700 transition-colors"
          onClick={() => {
            dispatch(setSelectedCompany(row));
            navigate(`/company/${row.id}/dashboard`);
          }}
          title="Open Company Workspace"
        >
          {row.name || '-'}
        </button>
      )
    },
    {
      id: 'contact',
      label: 'Contact Info',
      sortable: false,
      render: (val, row) => (
        <div className="flex flex-col">
          <span className="text-zinc-800 font-medium truncate max-w-[150px]" title={row.email}>{row.email || '-'}</span>
          <span className="text-zinc-500 text-xs truncate max-w-[150px]" title={row.phone}>{row.phone || '-'}</span>
        </div>
      )
    },
    {
      id: 'domain',
      label: 'Domain & Type',
      sortable: false,
      render: (val, row) => (
        <div className="flex flex-col">
          <span className="text-zinc-800 font-medium truncate max-w-[120px]" title={row.domain}>{row.domain || '-'}</span>
          <span className="text-zinc-500 text-xs truncate max-w-[120px]" title={row.companyType}>{row.companyType || '-'}</span>
        </div>
      )
    },
    {
      id: 'taxInfo',
      label: 'Tax Info',
      sortable: false,
      render: (val, row) => (
        <div className="flex flex-col">
          <span className="text-zinc-800 font-mono font-medium text-xs truncate max-w-[150px]" title={row.gstin}>{row.gstin || '-'}</span>
          <span className="text-zinc-500 font-mono text-[11px] truncate max-w-[150px]" title={row.pan}>{row.pan || '-'}</span>
        </div>
      )
    },
    {
      id: 'city',
      label: 'Location',
      sortable: true,
      render: (val, row) => {
        const locationText = [row.city, row.state, row.country].filter(Boolean).join(", ");
        return (
          <span className="text-zinc-700 truncate max-w-[150px]" title={locationText}>
            {locationText || '-'}
          </span>
        );
      }
    },
    {
      id: 'active',
      label: 'Status',
      sortable: true,
      align: 'center',
      render: (val, row) => <DataTableStatusBadge status={row.active} />
    }
  ], [dispatch, navigate]);

  // Filters
  const basicFilters = useMemo(() => [
    {
      id: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'All Statuses', value: 'All' },
        { label: 'Active', value: 'Active' },
        { label: 'Suspended', value: 'Suspended' },
      ]
    }
  ], []);

  // Row actions
  const rowActions = useMemo(() => {
    const actions = [
      {
        key: 'workspace',
        label: 'Open Workspace',
        icon: ExternalLink,
        onClick: (row) => {
          dispatch(setSelectedCompany(row));
          navigate(`/company/${row.id}/dashboard`);
        },
        tooltip: 'Open Company Workspace',
        className: 'hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] text-[var(--color-primary)]'
      },
      {
        key: 'view',
        label: 'View Details',
        icon: Eye,
        onClick: (row) => navigate(isOwnerPortal ? `/owner/companies/${row.id}` : `/super-admin/companies/${row.id}`),
        tooltip: 'View Details',
        className: 'hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]'
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: Edit,
        onClick: (row) => handleOpenEdit(row),
        tooltip: 'Edit Company',
        className: 'hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]'
      },
      {
        key: 'manage-users',
        label: 'Manage Users',
        icon: Users,
        onClick: (row) => {
          dispatch(setSelectedCompany(row));
          navigate(`/company/${row.id}/users`);
        },
        tooltip: 'Manage Users',
        className: 'hover:text-blue-600 hover:bg-blue-50'
      },
    ];

    // Only expose Super Admin-only operations (system module assignment) to Super Admin
    if (isSuperAdmin) {
      actions.push({
        key: 'manage-access',
        label: 'Manage Access',
        icon: ShieldAlert,
        onClick: (row) => setAssignTenant(row),
        tooltip: 'Manage Access',
        className: 'hover:text-emerald-600 hover:bg-emerald-50'
      });
    }

    // Toggle status (Active / Suspend)
    actions.push({
      key: 'toggle-status',
      label: (row) => (row.active ? 'Suspend' : 'Activate'),
      icon: (row) => (row.active ? AlertCircle : CheckCircle),
      onClick: (row) => handleToggle(row.id, row.active),
      tooltip: (row) => (row.active ? 'Suspend Company' : 'Activate Company'),
      className: (row) => row.active 
        ? 'hover:text-amber-600 hover:bg-amber-50' 
        : 'hover:text-emerald-600 hover:bg-emerald-50'
    });

    // Delete company - allowed for Super Admin and Owners (or users with explicit delete capability)
    if (isSuperAdmin || isOwner || canDelete?.('COMPANIES')) {
      actions.push({
        key: 'delete',
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: (row) => handleOpenDelete(row.id, row.name),
        tooltip: 'Delete Company'
      });
    }

    return actions;
  }, [navigate, dispatch, handleOpenEdit, handleToggle, isOwnerPortal, isSuperAdmin, isOwner, canDelete]);

  // Expanded Row
  const renderExpandedRow = (company) => {
    const addressParts = [
      company.address,
      company.addressLine2,
      company.city,
      company.state,
      company.country,
      company.postalCode,
    ].filter(Boolean);
    const location = addressParts.length > 0 ? addressParts.join(', ') : '—';

    return (
      <div className="p-4 bg-zinc-50/80 dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] rounded-xl whitespace-normal break-words">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="space-y-1 bg-white dark:bg-[#1D212C] p-3 rounded-lg border border-zinc-200/70 dark:border-[#2A2F3D] shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Legal Name</span>
            <p className="text-xs font-semibold text-zinc-900 dark:text-[#E6E8EE] break-words">{company.legalName || '—'}</p>
          </div>
          <div className="space-y-1 bg-white dark:bg-[#1D212C] p-3 rounded-lg border border-zinc-200/70 dark:border-[#2A2F3D] shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Base Currency</span>
            <p className="text-xs font-semibold text-zinc-800 dark:text-[#E6E8EE]">{company.baseCurrency || '—'}</p>
          </div>
          <div className="space-y-1 bg-white dark:bg-[#1D212C] p-3 rounded-lg border border-zinc-200/70 dark:border-[#2A2F3D] shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Website</span>
            <div className="text-xs font-medium text-blue-600 dark:text-[#4C8DFF] truncate">
              {company.website ? (
                <a
                  href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline inline-flex items-center gap-1 max-w-full"
                >
                  <span className="truncate">{company.website}</span>
                  <ExternalLink size={11} className="shrink-0 text-blue-500 dark:text-[#4C8DFF]" />
                </a>
              ) : '—'}
            </div>
          </div>
          <div className="space-y-1 bg-white dark:bg-[#1D212C] p-3 rounded-lg border border-zinc-200/70 dark:border-[#2A2F3D] shadow-2xs sm:col-span-2 lg:col-span-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Full Address</span>
            <p className="text-xs font-medium text-zinc-700 dark:text-[#A0A6B5] break-words leading-relaxed">{location}</p>
          </div>
          <div className="space-y-1 bg-white dark:bg-[#1D212C] p-3 rounded-lg border border-zinc-200/70 dark:border-[#2A2F3D] shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Created At</span>
            <p className="text-xs font-medium text-zinc-700 dark:text-[#A0A6B5]">
              {company.createdAt
                ? new Date(company.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                : '—'}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-zinc-50/50 dark:bg-[#0F1117] dark:bg-[#0F1117] min-w-0 min-h-0">
      <PageHeader
        title="Company Management"
        description="Super Administrator console to monitor and toggle client tenant instances."
      >
        <button onClick={() => handleOpenCreate()} className="btn-primary flex items-center gap-2">
          <PlusCircle size={16} />
          <span>Provision Tenant</span>
        </button>
      </PageHeader>

 <div className="flex-1 overflow-hidden flex flex-col min-w-0 min-h-0">
        <DataTable
          selectable
          selectedRows={selectedRows}
          onSelectionChange={setSelectedRows}
          columns={columns}
          visibleColumns={visibleColumns}
          onVisibleColumnsChange={setVisibleColumns}
          data={tenants}
          rowKey="id"
          loading={isLoading}
          isRefreshing={isFetching}
          
          // Search
          searchable
          searchValue={searchTerm || ''}
          searchPlaceholder="Search companies by name, code, domain, or email..."
          onSearchChange={setSearchTerm}
          createOption={{
            enabled: true,
            label: (val) => `Provision "${val}"`,
            description: 'Provision new tenant',
            onCreate: (term) => handleOpenCreate({ name: term })
          }}

          // Basic Filters
          filters={basicFilters}
          filterValues={filters}
          onFilterChange={(id, val) => {
            if (val === 'All') removeFilter(id);
            else setFilter(id, val);
          }}

          // Reset & Refresh
          onReset={handleReset}
          onRefresh={refetch}

          // Sorting
          sort={{ key: sortBy, direction: sortOrder }}
          onSortChange={({ key }) => handleColumnSort(key)}

          // Row Actions
          rowActions={rowActions}

          // Expandable Sub-rows
          expandedRowId={expandedRowId}
          onToggleExpand={(id) => setExpandedRowId(expandedRowId === id ? null : id)}
          renderExpandedRow={renderExpandedRow}

          // Pagination
          pagination={{
            page: paginationProps.currentPage,
            pageSize: paginationProps.pageSize,
            totalPages: totalPages || 1,
            totalElements: totalElements
          }}
          onPageChange={paginationProps.onPageChange}
          onPageSizeChange={paginationProps.onPageSizeChange}
          itemName="companies"

          // Empty State
          emptyMessage="No companies found"
          emptyDescription="Try adjusting your search keywords or filter criteria to find companies."
        />
      </div>

      <CompanyCreateEditModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        isSubmitting={isSubmitting}
        editingId={editingId}
        name={name} setName={setName}
        code={code} setCode={setCode}
        domain={domain} setDomain={setDomain}
        legalName={legalName} setLegalName={setLegalName}
        companyType={companyType} setCompanyType={setCompanyType}
        gst={gst} setGst={setGst}
        pan={pan} setPan={setPan}
        address={address} setAddress={setAddress}
        addressLine2={addressLine2} setAddressLine2={setAddressLine2}
        city={city} setCity={setCity}
        state={state} setState={setState}
        country={country} setCountry={setCountry}
        postalCode={postalCode} setPostalCode={setPostalCode}
        email={email} setEmail={setEmail}
        phone={phone} setPhone={setPhone}
        website={website} setWebsite={setWebsite}
        logo={logo} setLogo={setLogo}
        moduleId={moduleId} setModuleId={setModuleId}
        baseCurrency={baseCurrency} setBaseCurrency={setBaseCurrency}
        status={status} setStatus={setStatus}
        modulesLoading={modulesLoading}
        modulesData={modulesData}
        formError={formError}
        handleSave={handleSave}
      />

      <CompanyAssignModulesModal
        assignTenant={assignTenant}
        setAssignTenant={setAssignTenant}
        modulesLoading={modulesLoading}
        companyModulesLoading={companyModulesLoading}
        modulesData={modulesData}
        companyModulesData={companyModulesData}
        handleToggleAssign={handleToggleAssign}
      />

      <ConfirmModal
        open={deleteConfirm.open}
        title="Delete Company"
        message={
          <span>
            Are you sure you want to delete <span className="font-semibold text-zinc-900">"{deleteConfirm.name}"</span>?
          </span>
        }
        details="This action is irreversible and will permanently remove this company and its associated configuration."
        confirmLabel="Delete Company"
        cancelLabel="Cancel"
        loading={deleteConfirm.loading}
        loadingText="Deleting..."
        isDestructive={true}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
}

export { CompanyList as CompanyManagement };
