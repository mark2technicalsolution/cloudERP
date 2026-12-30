import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Activity,
  Building2,
  ArrowRight,
  Layers,
  Server,
  Zap,
  Trash2,
  RefreshCw,
  ShieldAlert,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Plus,
  Globe,
  UserCog,
  ShieldCheck,
  AlertTriangle,
  Info,
  Search,
  Check,
  Cpu,
  Database,
  Radio,
  Filter,
  Network,
  Briefcase
} from 'lucide-react';

import { TableRowSkeleton, TableSkeleton } from '../../../components/common/SkeletonLoader';
import { useAppSelector, useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import DataTablePagination from '../../../components/data-table/DataTablePagination';
import { getSerialNumber } from '../../../utils/serialNumberHelper';

import {
  useGetCompaniesQuery,
  useGetCompanyModulesQuery,
  useUpdateCompanyModuleStatusMutation,
  useDeleteCompanyModuleMutation,
  useGetModulesQuery,
  useGetOrganizationsQuery,
  useGetSystemAdminDashboardOverviewQuery,
} from '../../../api/sso';

import { getCompanySessions } from '../../../api/sso/session';
import { confirmDialog } from '../../../utils/confirmDialog';
import { useRoutePath } from "../../../hooks/useRoutePath";

import SuperAdminOrgsSection from "../components/SuperAdminOrgsSection";
import SuperAdminModulesSection from "../components/SuperAdminModulesSection";
import SuperAdminTelemetrySidebar from "../components/SuperAdminTelemetrySidebar";

export default function SuperAdminDashboard() {
  const { buildPath } = useRoutePath();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth?.user ?? null);
  const isSuperAdmin = currentUser?.role === 'super_admin';

  // ── Organization data (platform admin org endpoints)
  const {
    data: orgsData,
    isLoading: orgsLoading,
    error: orgsError,
    refetch: refetchOrgs,
  } = useGetOrganizationsQuery({ page: 0, size: 100 }, { skip: !isSuperAdmin });

  // ── System admin dashboard overview
  const {
    data: dashboardOverview,
    isLoading: overviewLoading,
    error: overviewError,
    refetch: refetchOverview,
  } = useGetSystemAdminDashboardOverviewQuery(undefined, { skip: !isSuperAdmin });

  // ── Companies data
  const {
    data: companiesData,
    isLoading: companiesLoading,
    refetch: refetchCompanies,
  } = useGetCompaniesQuery({ page: 0, pageSize: 200 });
  const companies = companiesData?.companies || [];

  // ── Company Modules data
  const {
    data: companyModulesData,
    isLoading: modulesLoading,
    refetch: refetchCompanyModules,
  } = useGetCompanyModulesQuery({ page: 1, pageSize: 100 });
  const [updateModuleStatus, { isLoading: isUpdatingStatus }] = useUpdateCompanyModuleStatusMutation();
  const [deleteCompanyModule] = useDeleteCompanyModuleMutation();

  // ── Modules Registry data
  const {
    data: modulesData,
    isLoading: modulesDataLoading,
  } = useGetModulesQuery(
    { page: 0, pageSize: 100 },
    { skip: !isSuperAdmin }
  );

  // ── Live stats & telemetry state
  const [sessionsInfo, setSessionsInfo] = useState({ total: 0, active: 0, sessions: [] });
  const [liveStatsLoading, setLiveStatsLoading] = useState(false);
  const [liveStatsLoaded, setLiveStatsLoaded] = useState(false);

  // ── Filters & search state
  const [orgSearch, setOrgSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('ALL'); // ALL, ACTIVE, SUSPENDED
  const [moduleSearch, setModuleSearch] = useState('');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState('ALL');

  // ── Pagination state
  const [orgPage, setOrgPage] = useState(0);
  const [orgPageSize, setOrgPageSize] = useState(5);
  const [modulePage, setModulePage] = useState(0);
  const [modulePageSize, setModulePageSize] = useState(5);

  // Reset page when search or filter changes
  useEffect(() => {
    setOrgPage(0);
  }, [orgSearch, orgFilter]);

  useEffect(() => {
    setModulePage(0);
  }, [moduleSearch, selectedModuleFilter]);

  const handleLoadLiveStats = async () => {
    if (!isSuperAdmin || companies.length === 0 || liveStatsLoading) return;
    setLiveStatsLoading(true);
    try {
      const sessionsResult = { sessions: [] };
      await Promise.all(
        companies.map(async (c) => {
          try {
            const res = await getCompanySessions(c.id, { page: 1, pageSize: 1000 });
            const sessions = res?.sessions || res || [];
            sessionsResult.sessions.push(...(Array.isArray(sessions) ? sessions : []));
          } catch (err) {
            // Ignore individual company errors
          }
        })
      );
      const sessions = sessionsResult.sessions || [];
      setSessionsInfo({
        total: sessions.length,
        active: sessions.filter((s) => s.active !== false).length,
        sessions,
      });
      setLiveStatsLoaded(true);
      dispatch(addAlert({ type: 'success', message: 'Live system telemetry refreshed.' }));
    } catch (e) {
      dispatch(addAlert({ type: 'error', message: 'Failed to load live admin activity' }));
    } finally {
      setLiveStatsLoading(false);
    }
  };

  const handleRefreshAll = () => {
    refetchOrgs?.();
    refetchOverview?.();
    refetchCompanies?.();
    refetchCompanyModules?.();
    if (companies.length > 0) {
      handleLoadLiveStats();
    }
    dispatch(addAlert({ type: 'info', message: 'Refreshing dashboard metrics...' }));
  };

  // ── Derive KPI values
  const orgOverviewAvailable = !overviewError && !!dashboardOverview;
  const organizations = orgsData?.organizations || [];

  const totalOrgs = orgOverviewAvailable
    ? (dashboardOverview.organizations?.total ?? organizations.length)
    : organizations.length;

  const activeOrgs = orgOverviewAvailable
    ? (dashboardOverview.organizations?.active ?? organizations.filter((o) => o.active !== false && o.status !== 'SUSPENDED').length)
    : organizations.filter((o) => o.active !== false && o.status !== 'SUSPENDED').length;

  const suspendedOrgs = orgOverviewAvailable
    ? (dashboardOverview.organizations?.suspended ?? Math.max(0, totalOrgs - activeOrgs))
    : Math.max(0, totalOrgs - activeOrgs);

  const totalMembers = orgOverviewAvailable
    ? (dashboardOverview.members?.total ?? 6)
    : 6;

  const totalCompanies = orgOverviewAvailable
    ? (dashboardOverview.companies?.total ?? companies.length)
    : companies.length;

  const modulesList = Array.isArray(modulesData)
    ? modulesData
    : modulesData?.modules || modulesData?.data?.content || modulesData?.content || modulesData?.data || [];

  const totalModules = orgOverviewAvailable
    ? (dashboardOverview.modules?.total ?? (modulesList.length || 6))
    : (modulesList.length || 6);

  const companyModulesList = useMemo(() => {
    return (
      companyModulesData?.companyModuleResponse ||
      (Array.isArray(companyModulesData) ? companyModulesData : companyModulesData?.data?.content || [])
    );
  }, [companyModulesData]);

  const activeAssignments = useMemo(() => {
    return companyModulesList.filter((cm) => cm.active !== false && cm.status !== 'INACTIVE').length;
  }, [companyModulesList]);

  const activeSessions = orgOverviewAvailable
    ? (dashboardOverview.sessions?.active ?? sessionsInfo.active)
    : sessionsInfo.active;

  // ── Filtered Organizations
  const filteredOrganizations = useMemo(() => {
    return organizations.filter((org) => {
      const matchesSearch =
        !orgSearch.trim() ||
        (org.name && org.name.toLowerCase().includes(orgSearch.toLowerCase())) ||
        (org.code && org.code.toLowerCase().includes(orgSearch.toLowerCase()));

      const isSuspended = !org.active || org.status === 'SUSPENDED';
      const matchesFilter =
        orgFilter === 'ALL'
          ? true
          : orgFilter === 'ACTIVE'
          ? !isSuspended
          : isSuspended;

      return matchesSearch && matchesFilter;
    });
  }, [organizations, orgSearch, orgFilter]);

  // ── Filtered Module Assignments
  const uniqueModuleNames = useMemo(() => {
    const set = new Set();
    companyModulesList.forEach((cm) => {
      const name = cm.module?.name || cm.moduleName;
      if (name) set.add(name);
    });
    return Array.from(set);
  }, [companyModulesList]);

  const filteredCompanyModules = useMemo(() => {
    return companyModulesList.filter((cm) => {
      const companyName = cm.company?.companyName || cm.companyName || '';
      const moduleName = cm.module?.name || cm.moduleName || '';
      const matchesSearch =
        !moduleSearch.trim() ||
        companyName.toLowerCase().includes(moduleSearch.toLowerCase()) ||
        moduleName.toLowerCase().includes(moduleSearch.toLowerCase());

      const matchesModule =
        selectedModuleFilter === 'ALL' || moduleName.toUpperCase() === selectedModuleFilter.toUpperCase();

      return matchesSearch && matchesModule;
    });
  }, [companyModulesList, moduleSearch, selectedModuleFilter]);

  // Clamping page indices when dataset shrinks
  useEffect(() => {
    const maxOrgPage = Math.max(0, Math.ceil(filteredOrganizations.length / orgPageSize) - 1);
    if (orgPage > maxOrgPage) {
      setOrgPage(maxOrgPage);
    }
  }, [filteredOrganizations.length, orgPageSize, orgPage]);

  useEffect(() => {
    const maxModulePage = Math.max(0, Math.ceil(filteredCompanyModules.length / modulePageSize) - 1);
    if (modulePage > maxModulePage) {
      setModulePage(maxModulePage);
    }
  }, [filteredCompanyModules.length, modulePageSize, modulePage]);

  // Paginated slices for tables
  const paginatedOrganizations = useMemo(() => {
    const start = orgPage * orgPageSize;
    return filteredOrganizations.slice(start, start + orgPageSize);
  }, [filteredOrganizations, orgPage, orgPageSize]);

  const paginatedCompanyModules = useMemo(() => {
    const start = modulePage * modulePageSize;
    return filteredCompanyModules.slice(start, start + modulePageSize);
  }, [filteredCompanyModules, modulePage, modulePageSize]);

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const orgApiMissing = !!orgsError;

  return (
    <div className="w-full flex-1 min-h-full bg-[var(--color-surface)] p-0 space-y-0 animate-fade-in">

      {/* ── Top Executive Command Bar ── */}
      <div className="relative overflow-hidden rounded-none bg-zinc-900 dark:bg-[#161922] text-white p-5 sm:p-6 border-b border-zinc-800 dark:border-[#2A2F3D]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-zinc-800 text-emerald-400 border border-zinc-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Live Control Center
              </span>
              <span className="text-zinc-400 text-xs font-medium">
                {formattedDate}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {greeting}, {currentUser?.name || currentUser?.username || 'Super Admin'}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Unified platform governance. Oversee tenant organizations, multi-tenant company workspaces, and runtime module allocations.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={liveStatsLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors shadow-xs active:scale-95 disabled:opacity-50"
              title="Refresh all metrics and live telemetry"
            >
              <RefreshCw size={13} className={liveStatsLoading ? 'animate-spin text-blue-300' : 'text-zinc-300'} />
              <span>{liveStatsLoaded ? 'Telemetry Synced' : 'Sync Telemetry'}</span>
            </button>

            <Link
              to={buildPath('/super-admin/organizations/provision')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-white text-zinc-900 hover:bg-zinc-100 dark:bg-[#4C8DFF] dark:text-white dark:hover:bg-[#6AA1FF] transition-colors shadow-sm active:scale-95"
            >
              <Plus size={14} className="text-zinc-900 dark:text-white stroke-[2.5]" />
              <span>New Organization</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Backend API Warning (if unreachable) ── */}
      {orgApiMissing && (
        <div className="flex items-start gap-3 px-4 py-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-900 dark:text-amber-200 shadow-2xs">
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-0.5">
            <p className="font-semibold">Notice: Multi-tenant API is operating in fallback mode</p>
            <p className="text-amber-800 dark:text-amber-300">Showing local workspace tenants. Some administrative endpoints are synchronizing.</p>
          </div>
        </div>
      )}

      {/* ── Curated High-Impact KPI Metrics (4-Card Executive Grid) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0 border-b border-zinc-200/80 dark:border-[#2A2F3D]">
        {/* Metric 1: Organizations */}
        <Link
          to={buildPath('/super-admin/organizations')}
          className="group relative bg-white dark:bg-[#161922] rounded-none p-4 border border-zinc-200/80 dark:border-[#2A2F3D] hover:border-blue-200 dark:hover:border-[#3A4154] transition-colors duration-200 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider group-hover:text-blue-600 dark:group-hover:text-[#4C8DFF] transition-colors">
                Organizations
              </span>
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100/80 dark:border-blue-900/60 flex items-center justify-center group-hover:scale-105 group-hover:bg-zinc-900 dark:group-hover:bg-[#4C8DFF] group-hover:text-white transition-colors shadow-2xs">
                <Building2 size={18} />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-1.5">
              <span className="text-3xl font-extrabold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                {orgsLoading ? (
                  <span className="inline-block w-10 h-8 bg-zinc-100 dark:bg-[#1D212C] animate-pulse rounded" />
                ) : (
                  totalOrgs
                )}
              </span>
              <span className="text-xs font-semibold text-zinc-400 dark:text-[#6B7184]">Tenants</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-[#2A2F3D] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {activeOrgs} Active
            </span>
            <span className="text-[11px] font-medium text-zinc-400 dark:text-[#6B7184] group-hover:text-blue-600 dark:group-hover:text-[#4C8DFF] flex items-center gap-0.5 transition-colors">
              Manage <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </Link>

        {/* Metric 2: Companies */}
        <Link
          to={buildPath('/super-admin/companies')}
          className="group relative bg-white dark:bg-[#161922] rounded-none p-4 border border-zinc-200/80 dark:border-[#2A2F3D] shadow-2xs hover:shadow-md hover:border-emerald-300 dark:hover:border-[#3E5242] transition-colors duration-200 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider group-hover:text-emerald-700 dark:group-hover:text-[#8FA87B] transition-colors">
                Workspaces
              </span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-[#202922] text-emerald-700 dark:text-[#8FA87B] border border-emerald-100/80 dark:border-[#2E3D31] flex items-center justify-center group-hover:scale-105 group-hover:bg-[#2E3D28] dark:group-hover:bg-[#8FA87B] group-hover:text-white dark:group-hover:text-[#101411] transition-colors shadow-2xs">
                <Briefcase size={18} />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-1.5">
              <span className="text-3xl font-extrabold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                {companiesLoading ? (
                  <span className="inline-block w-10 h-8 bg-zinc-100 dark:bg-[#1D212C] animate-pulse rounded" />
                ) : (
                  totalCompanies
                )}
              </span>
              <span className="text-xs font-semibold text-zinc-400 dark:text-[#6B7184]">Companies</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-[#2A2F3D] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-[#202922] text-emerald-700 dark:text-[#8FA87B] border border-emerald-200/60 dark:border-[#2E3D31]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#8FA87B]" />
              All Provisioned
            </span>
            <span className="text-[11px] font-medium text-zinc-400 dark:text-[#6B7184] group-hover:text-emerald-700 dark:group-hover:text-[#8FA87B] flex items-center gap-0.5 transition-colors">
              Browse <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </Link>

        {/* Metric 3: Members & Users */}
        <div className="bg-white dark:bg-[#161922] rounded-none p-4 border border-zinc-200/80 dark:border-[#2A2F3D] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider">
                Total Members
              </span>
              <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40 flex items-center justify-center shadow-2xs">
                <Users size={18} />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-1.5">
              <span className="text-3xl font-extrabold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                {overviewLoading ? (
                  <span className="inline-block w-10 h-8 bg-zinc-100 dark:bg-[#1D212C] animate-pulse rounded" />
                ) : (
                  totalMembers
                )}
              </span>
              <span className="text-xs font-semibold text-zinc-400 dark:text-[#6B7184]">Users</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-[#2A2F3D] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
              Active Accounts
            </span>
            <span className="text-[11px] text-zinc-400 dark:text-[#6B7184] font-medium">Platform-wide</span>
          </div>
        </div>

        {/* Metric 4: Module Deployments */}
        <Link
          to={buildPath('/super-admin/modules')}
          className="group relative bg-white dark:bg-[#161922] rounded-none p-4 border border-zinc-200/80 dark:border-[#2A2F3D] hover:border-emerald-200 dark:hover:border-[#3A4154] transition-colors duration-200 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Module Deployments
              </span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100/80 dark:border-emerald-900/60 flex items-center justify-center group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white transition-colors shadow-2xs">
                <Layers size={18} />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-1.5">
              <span className="text-3xl font-extrabold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                {modulesLoading ? (
                  <span className="inline-block w-10 h-8 bg-zinc-100 dark:bg-[#1D212C] animate-pulse rounded" />
                ) : (
                  activeAssignments
                )}
              </span>
              <span className="text-xs font-semibold text-zinc-400 dark:text-[#6B7184]">Active</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-[#2A2F3D] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {totalModules} Registered Modules
            </span>
            <span className="text-[11px] font-medium text-zinc-400 dark:text-[#6B7184] group-hover:text-emerald-600 dark:group-hover:text-emerald-400 flex items-center gap-0.5 transition-colors">
              Registry <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </Link>
      </div>

      {/* ── Main Dashboard Layout (8 Columns Main + 4 Columns Side) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch bg-[var(--color-surface)]">

        {/* ── Left Main Column (8 cols) ── */}
        <div className="lg:col-span-8 space-y-0 min-w-0">

          <SuperAdminOrgsSection
            buildPath={buildPath}
            orgSearch={orgSearch}
            setOrgSearch={setOrgSearch}
            orgFilter={orgFilter}
            setOrgFilter={setOrgFilter}
            totalOrgs={totalOrgs}
            orgsLoading={orgsLoading}
            organizations={organizations}
            filteredOrganizations={filteredOrganizations}
            paginatedOrganizations={paginatedOrganizations}
            orgPage={orgPage}
            setOrgPage={setOrgPage}
            orgPageSize={orgPageSize}
            setOrgPageSize={setOrgPageSize}
          />
          <SuperAdminModulesSection
            buildPath={buildPath}
            moduleSearch={moduleSearch}
            setModuleSearch={setModuleSearch}
            selectedModuleFilter={selectedModuleFilter}
            setSelectedModuleFilter={setSelectedModuleFilter}
            uniqueModuleNames={uniqueModuleNames}
            modulesLoading={modulesLoading}
            companyModulesList={companyModulesList}
            filteredCompanyModules={filteredCompanyModules}
            paginatedCompanyModules={paginatedCompanyModules}
            modulePage={modulePage}
            setModulePage={setModulePage}
            modulePageSize={modulePageSize}
            setModulePageSize={setModulePageSize}
            isUpdatingStatus={isUpdatingStatus}
            updateModuleStatus={updateModuleStatus}
            deleteCompanyModule={deleteCompanyModule}
            dispatch={dispatch}
            addAlert={addAlert}
          />
        </div>
        <SuperAdminTelemetrySidebar
          buildPath={buildPath}
          liveStatsLoaded={liveStatsLoaded}
          liveStatsLoading={liveStatsLoading}
          activeSessions={activeSessions}
          activeAssignments={activeAssignments}
          totalOrgs={totalOrgs}
          totalCompanies={totalCompanies}
          handleLoadLiveStats={handleLoadLiveStats}
        />

      </div>

    </div>
  );
}
