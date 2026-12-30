import { workspaceCrumbs } from '../routes/workspace.js';
import React, { useState, useCallback, useMemo, useEffect, useRef, Suspense } from 'react'
import CompanySidebarShell from "./CompanySidebarShell";
import { useLogoutApiMutation, authApi } from '../features/auth/services/authApi';
import { Outlet, Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import {
  LayoutDashboard, Building2, Users, ShieldCheck, Layers, Activity, Globe,
  Settings, LineChart, IndianRupee, UserCheck, Package, ShoppingCart, Store,
  LogOut, Menu, X, ChevronDown, ChevronRight, User, Bell, Factory,
  FileText, CreditCard, BarChart3, Briefcase, Calendar, ClipboardList,
  Boxes, Warehouse, ArrowLeftRight, Tag, TrendingUp, UserPlus, Clock,
  BadgeCheck, Truck, ClipboardCheck, Cog, ScrollText, Search, Key, Target,
  Network, FolderTree, PieChart, BookOpen, PackageOpen, AlertTriangle, ShieldAlert,
  CheckCircle2, MessageSquare, Keyboard
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { clearSelectedCompany, setSelectedCompany } from '../features/company-management/companySlice'
import { removeCookie, clearLegacyAuthCookies } from '../utils/cookieHelper'
// removed useLogoutMutation
import { ToastNotification } from './AuthLayout'
import { addAlert } from '../features/notifications/notificationSlice'
import { persistor, resetStore } from '../app/store'
import { baseApi } from '../api/common/baseApi'
import { useGetCompanyModulesQuery } from '../api/sso'
import { MODULE_DEFINITIONS, getAccessibleModuleKeys, getFirstAccessibleDashboardPath, normalizeModuleKey, getPermissionModuleKeys } from '../utils/moduleAccess'
import { isOwnerUser as checkIsOwnerUser } from '../utils/moduleNormalization'
import MarkLogo from '../components/common/MarkLogo'

import NotificationBell from '../components/common/NotificationBell'
import { useChatNavigation } from '../features/chat/hooks/useChatNavigation'
import { performSafeAutoCheckOut } from '../api/hr/hr.api'

import { useRBAC } from '../utils/rbac'
import { useRoutePath } from '../hooks/useRoutePath'
import { useAccessMode } from '../hooks/useAccessMode'

import AccountantLayout from './AccountantLayout'
import OwnerLayout from './OwnerLayout'
import { selectAuthContext } from '../features/auth/authSlice'
import { useSidebar } from './SidebarContext'
import RouteLoading from '../routes/RouteLoading'

import SidebarNavItem from './SidebarNavItem'
import { useKeyboardShortcuts } from '../context/ShortcutContext'
import { buildDynamicSidebar } from './dynamicSidebarConfig'

import WorkspaceCard from '../features/account/components/WorkspaceCard'
import CompanyDetailsPopup from '../features/account/components/CompanyDetailsPopup'
import SwitchTenantPopup from '../features/account/components/SwitchTenantPopup'
import { fetchAccountCompanies, selectAccountCompanies, clearAccountCompany } from '../features/account/store/accountCompanySlice'
import SearchAccount from '../components/common/SearchAccount'
import SubscriptionNoticeBanner from '../components/common/SubscriptionNoticeBanner'
import ErrorBoundary from '../components/common/ErrorBoundary'
import ThemeToggle from '../components/common/ThemeToggle'

export default function CompanyLayout() {


  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const isWorkflowSettingsPage = location.pathname.includes('/settings/workflow');
  const isFullHeightPage = location.pathname.includes('create-from-order') ||
    location.pathname.endsWith('/users') ||
    location.pathname.includes('/roles') ||
    location.pathname.includes('/portal-access') ||
    (!isWorkflowSettingsPage && (
      location.pathname.includes('/workflows') ||
      location.pathname.includes('/workflow')
    )) ||
    location.pathname.includes('/chat');
  const { companyId } = useParams()

  const currentUser = useAppSelector((s) => s.auth?.user ?? null)
  const permissions = useAppSelector((s) => s.auth?.permissions) || []
  const sessionStatus = useAppSelector((s) => s.auth?.sessionStatus)
  const activeCompanyId = useAppSelector((s) => s.auth?.activeCompanyId)
  const selectedCompany = useAppSelector((s) => s.company.selectedCompany)
  const [isSyncingCompanyContext, setIsSyncingCompanyContext] = useState(false)

  const effectiveUser = currentUser;

  const {
    isTrial,
    isActive,
    isReadOnly,
    isBlocked,
    daysRemaining,
    organization,
  } = useAccessMode();

  const { isCollapsed, toggleCollapse, mobileOpen, setMobileOpen, closeMobile } = useSidebar();
  const desktopSidebarOpen = !isCollapsed;
  const [desktop, setDesktop] = useState(() => window.innerWidth >= 1024);
  const mobileSidebarOpen = !desktop && mobileOpen;
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const sync = () => {
      setDesktop(media.matches);
      if (media.matches) closeMobile();
    };
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [closeMobile]);

  const [profileOpen, setProfileOpen] = useState(false)
  const [workspacePopupOpen, setWorkspacePopupOpen] = useState(false)
  const [switchTenantPopupOpen, setSwitchTenantPopupOpen] = useState(false)
  const [headerCompanySwitchOpen, setHeaderCompanySwitchOpen] = useState(false)
  const workspaceRef = useRef(null)
  const headerCompanyTriggerRef = useRef(null)
  const { isChatActive, toggleChat } = useChatNavigation(companyId)

  const accountCompanies = useAppSelector(selectAccountCompanies)

  const handleToggleSidebar = useCallback(() => {
    if (window.innerWidth >= 1024) {
      toggleCollapse();
    } else {
      setMobileOpen(true);
    }
  }, [toggleCollapse, setMobileOpen]);

  const closeMobileSidebar = useCallback(() => closeMobile(), [closeMobile]);

  useEffect(() => {
    if (!workspacePopupOpen) return
    function handle(e) {
      if (workspaceRef.current && !workspaceRef.current.contains(e.target)) {
        setWorkspacePopupOpen(false)
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [workspacePopupOpen])

  const authContext = useAppSelector(selectAuthContext);
  const membership = authContext?.membership;
  const rawRole = effectiveUser?.role || authContext?.user?.role || 'employee';
  const userRole = String(Array.isArray(rawRole) ? (rawRole[0]?.name || rawRole[0]) : (rawRole?.name || rawRole)).toLowerCase();
  const { canViewModule, isOwner: rbacIsOwner } = useRBAC()
  const isOwnerUser = Boolean(
    rbacIsOwner ||
    checkIsOwnerUser(authContext) ||
    checkIsOwnerUser(effectiveUser) ||
    membership?.memberType === 'OWNER' ||
    userRole === 'owner' ||
    membership?.membershipType === 'OWNER'
  );
  const canSwitchTenant =
    isOwnerUser ||
    userRole === 'super_admin' ||
    !effectiveUser?.isTenantLocked ||
    (authContext?.companies && authContext.companies.length > 0) ||
    accountCompanies.length > 0 ||
    !(effectiveUser?.companyCode || effectiveUser?.companyId);

  const layoutShortcuts = useMemo(() => ({
    OPEN_GOTO: () => {
      window.dispatchEvent(new CustomEvent('erp:open-goto'));
    },
    SWITCH_COMPANY: () => {
      if (canSwitchTenant) {
        setHeaderCompanySwitchOpen((prev) => !prev);
      }
    },
  }), [canSwitchTenant]);
  const { openHelp } = useKeyboardShortcuts(layoutShortcuts);
  const isSuperAdminGlobal = userRole === 'super_admin' && location.pathname.startsWith('/super-admin');
  const skipCompanyModules = isSuperAdminGlobal || !companyId || (userRole !== 'super_admin' && userRole !== 'company_admin' && !isOwnerUser);
  const {
    data: companyModulesData,
    isLoading: companyModulesLoading,
    isFetching: companyModulesFetching,
  } = useGetCompanyModulesQuery(
    { pageSize: 5000 },
    { skip: skipCompanyModules }
  )
  const accessLoading = !skipCompanyModules && !companyModulesData && (companyModulesLoading || companyModulesFetching)
  const { buildPath } = useRoutePath()
  const companySettingsPath = isSuperAdminGlobal
    ? '/super-admin/settings'
    : companyId
      ? `/company/${companyId}/settings`
      : '/settings'

  const effectiveCompanyId = companyId || selectedCompany?.id || authContext?.activeCompanyId || authContext?.currentCompany?.id || null;

  // Compute permission-derived module keys. If backend-provided permissions are empty,
  // fall back to RBAC checks (role + token) so we don't block navigation incorrectly.
  const permissionKeysFromState = getPermissionModuleKeys(permissions, userRole, membership?.memberType)
  const effectivePermissionKeys = (permissionKeysFromState && permissionKeysFromState.length > 0)
    ? permissionKeysFromState
    : MODULE_DEFINITIONS.map(m => m.key).filter(k => canViewModule(k))

  const accessibleModuleKeys = getAccessibleModuleKeys({
    userRole: isOwnerUser ? 'owner' : userRole,
    memberType: isOwnerUser ? 'OWNER' : membership?.memberType,
    permissions: effectivePermissionKeys,
    companyModulesData,
    companyId: effectiveCompanyId,
    authModules: authContext?.modules,
    isOwner: isOwnerUser,
    authContext,
  })

  const sidebarLinks = useMemo(() => {
    return buildDynamicSidebar({
      authContext,
      userRole,
      companyId: effectiveCompanyId,
      isSuperAdminGlobal,
      permissions,
    });
  }, [authContext, userRole, effectiveCompanyId, isSuperAdminGlobal, permissions]);

  useEffect(() => {
    if (userRole === 'super_admin' && companyId === '000000' && !location.pathname.startsWith('/super-admin')) {
      navigate('/super-admin/dashboard', { replace: true });
      return;
    }

    if (companyId && selectedCompany?.id !== companyId) {
      dispatch(setSelectedCompany({ id: companyId }));
      // Completely refresh the selected company's authorization context
      setIsSyncingCompanyContext(true);
      const req = dispatch(authApi.endpoints.ssoGetMe.initiate(companyId, { subscribe: false, forceRefetch: true }));
      Promise.resolve(req).finally(() => setIsSyncingCompanyContext(false));
    }
  }, [companyId, selectedCompany?.id, dispatch, userRole, location.pathname, navigate]);

  useEffect(() => {
    if (effectiveUser && accountCompanies.length === 0 && !isSuperAdminGlobal) {
      dispatch(fetchAccountCompanies())
    }
  }, [effectiveUser, accountCompanies.length, dispatch, isSuperAdminGlobal])

  useEffect(() => {
    if (isSuperAdminGlobal || !companyId) return
    if (accessLoading || isSyncingCompanyContext) return
    if (sessionStatus === 'idle' || sessionStatus === 'checking') return
    if (activeCompanyId && String(activeCompanyId) !== String(companyId)) return

    // Super admins and organization/company owners bypass company module guard
    if (userRole === 'super_admin' || isOwnerUser) return

    const pathSegments = location.pathname.split('/').filter(Boolean)
    if (pathSegments.length < 3) return

    const modulePathStr = pathSegments[2]

    // Only genuine non-module company utility routes bypass module checks
    const globalCompanyRoutes = [
      'dashboard', 'company-dashboard', 'settings', 'security', 'features', 'permissions', 'profile',
      'workflows', 'workflow', 'approvals'
    ]
    if (globalCompanyRoutes.includes(modulePathStr)) return

    const currentModuleKey = normalizeModuleKey(modulePathStr)
    if (currentModuleKey && !accessibleModuleKeys.includes(currentModuleKey)) {
      console.warn(`[RBAC] Access Denied for module: ${currentModuleKey}. Allowed:`, accessibleModuleKeys)
      navigate('/403', { replace: true })
    }
  }, [accessLoading, isSyncingCompanyContext, sessionStatus, activeCompanyId, accessibleModuleKeys, companyId, isSuperAdminGlobal, userRole, isOwnerUser, location.pathname, navigate])

  const [logoutApi] = useLogoutApiMutation()

  const handleLogout = useCallback(async () => {
    // 0) Best-effort idempotent HR auto punch-out before clearing tokens
    await performSafeAutoCheckOut(effectiveCompanyId);

    // 1) Call logout endpoint FIRST while we still have the auth token
    try {
      await logoutApi().unwrap()
    } catch (err) {
      // Ignore — local cleanup happens regardless
    }

    // 2) Strip credentials so no subsequent API call can carry a valid token
    removeCookie("ACCESS_TOKEN");
    removeCookie("ACCESS_TOKEN_REFRESH");
    clearLegacyAuthCookies();
    localStorage.removeItem("auth_user");
    localStorage.removeItem("auth_permissions");
    localStorage.removeItem("selected_company");

    // 3) Reset all client-side state
    dispatch(baseApi.util.resetApiState())
    dispatch(resetStore())

    if (persistor) {
      try {
        await persistor.flush()
        await persistor.purge()
      } catch (e) {
        // Ignore
      }
    }

    localStorage.removeItem("persist:root");
    localStorage.clear();
    sessionStorage.clear()

    navigate('/', { replace: true })
  }, [dispatch, userRole, logoutApi, navigate])

  const handleSwitchCompany = useCallback(() => {
    dispatch(clearSelectedCompany())
    navigate('/company-select')
  }, [dispatch, navigate])

  // Breadcrumbs
  const breadcrumbs = workspaceCrumbs(location.pathname)

  const currentCompanyRoles = authContext?.currentCompany?.membership?.roles ||
    (authContext?.currentCompany?.membership?.role ? [authContext.currentCompany.membership.role] : []);
  const activeRoleName = authContext?.currentCompany?.membership?.role?.name ||
    (currentCompanyRoles[0]?.name) ||
    authContext?.user?.role ||
    userRole;

  const isAccountant =
    String(activeRoleName).toUpperCase() === 'ACCOUNTANT' ||
    String(activeRoleName).toUpperCase() === 'ROLE_ACCOUNTANT' ||
    (currentCompanyRoles.length > 0 && currentCompanyRoles.some((r) => {
      const name = typeof r === 'string' ? r : (r?.name || r?.code || '');
      return String(name).toUpperCase() === 'ACCOUNTANT' || String(name).toUpperCase() === 'ROLE_ACCOUNTANT';
    })) ||
    (currentCompanyRoles.length === 0 && !authContext?.currentCompany?.membership?.role && (
      userRole?.toUpperCase() === 'ACCOUNTANT' ||
      (Array.isArray(effectiveUser?.roles) && effectiveUser.roles.some((r) => {
        const name = typeof r === 'string' ? r : (r?.name || r?.code || '');
        return String(name).toUpperCase() === 'ACCOUNTANT' || String(name).toUpperCase() === 'ROLE_ACCOUNTANT';
      }))
    ));

  if (userRole === 'super_admin' && companyId === '000000' && !location.pathname.startsWith('/super-admin')) {
    return null; // Return null to prevent child components from mounting and firing bad API requests while the useEffect redirects.
  }

  if (isAccountant) {
    return <AccountantLayout />
  }

  const sidebarContent = useMemo(() => (
    <>
      {/* Brand */}
      <div className="h-[56px] pl-4 pr-12 lg:px-6 flex items-center gap-2 shrink-0 bg-transparent border-b border-zinc-100/50 dark:border-[#2A2F3D]">
        <div className="w-24 h-10 flex items-center justify-start transform transition-transform hover:scale-105">
          <MarkLogo variant="auto" className="w-full h-full object-contain object-left" />
        </div>
        {selectedCompany && !isSuperAdminGlobal && (
          <span className="ml-auto text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2 py-0.5 rounded border border-zinc-200/50 dark:border-zinc-700/50 uppercase tracking-wider">
            {(effectiveUser?.role || authContext?.user?.role || membership?.memberType || (isOwnerUser ? 'Owner' : 'Member')).toString().replace(/^ROLE_/i, '').replace(/_/g, ' ')}
          </span>
        )}
        {isSuperAdminGlobal && (
          <span className="ml-auto text-[10px] font-bold bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded border border-teal-200/50 dark:border-teal-700/40 uppercase tracking-wider">
            Admin
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 min-h-0 px-3 py-4 overflow-y-auto space-y-0.5 custom-scrollbar">
        {sidebarLinks.map((item) => (
          <SidebarNavItem key={item.id} item={item} location={location} onLinkClick={closeMobileSidebar} />
        ))}
        <SidebarNavItem
          item={{ id: 'company-settings', label: 'Settings', path: companySettingsPath, icon: Settings }}
          location={location}
          onLinkClick={closeMobileSidebar}
        />
      </nav>

      {/* Company context footer */}
      {selectedCompany && !isSuperAdminGlobal && (
        <div className="shrink-0 px-3 py-3 border-t border-[var(--color-border)] bg-[var(--color-surface-2)]/60">
          <div className="relative" ref={workspaceRef}>
            <WorkspaceCard onClick={() => { setSwitchTenantPopupOpen(false); setWorkspacePopupOpen(prev => !prev); }} isOpen={workspacePopupOpen} />
            <CompanyDetailsPopup open={workspacePopupOpen} />
          </div>
          <div className="mt-3 flex flex-col gap-2 relative">
            <SwitchTenantPopup
              open={switchTenantPopupOpen}
              onClose={() => setSwitchTenantPopupOpen(false)}
            />
            {canSwitchTenant && (
              <button
                type="button"
                onClick={() => { setWorkspacePopupOpen(false); setSwitchTenantPopupOpen(prev => !prev); }}
                className="w-full flex items-center justify-center gap-2 text-[11px] font-semibold py-2 rounded-xl border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1D212C] hover:bg-[var(--color-surface-2)] dark:hover:bg-[#222736] text-[var(--color-text-primary)] dark:text-[#E6E8EE] transition-colors duration-200 shadow-sm active:scale-[0.98] cursor-pointer"
              >
                <ArrowLeftRight size={14} />
                Switch Tenant
              </button>
            )}
            {isOwnerUser && (
              <Link
                to="/owner/dashboard"
                className="w-full flex items-center justify-center gap-2 text-[11px] font-semibold py-2 rounded-xl border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1D212C] hover:bg-zinc-50 dark:hover:bg-[#222736] hover:border-zinc-300 dark:hover:border-[#3A4154] text-zinc-700 dark:text-[#E6E8EE] transition-colors duration-200 shadow-sm active:scale-[0.98]"
              >
                <Building2 size={14} className="text-zinc-500 dark:text-[#A0A6B5]" />
                Exit to Owner Console
              </Link>
            )}
            {userRole === 'super_admin' && !isSuperAdminGlobal && (
              <Link
                to="/super-admin/dashboard"
                className="w-full flex items-center justify-center gap-2 text-[11px] font-semibold py-2 rounded-xl border-none bg-zinc-800 hover:bg-zinc-700 text-white transition-colors duration-200 shadow-md active:scale-[0.98]"
              >
                <LogOut size={14} />
                Exit to Global Console
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  ), [selectedCompany, isSuperAdminGlobal, sidebarLinks, location, closeMobileSidebar, workspacePopupOpen, switchTenantPopupOpen, canSwitchTenant, effectiveUser, handleSwitchCompany, userRole, isOwnerUser, companySettingsPath]);

  return (
    <div className="min-h-screen min-h-dvh h-screen h-dvh bg-transparent flex font-sans selection:bg-zinc-200 selection:text-zinc-900 dark:selection:bg-[#4C8DFF]/30 dark:selection:text-white overflow-hidden">

      <CompanySidebarShell
        desktopSidebarOpen={desktopSidebarOpen}
        mobileSidebarOpen={mobileSidebarOpen}
        closeMobile={closeMobile}
        sidebarContent={sidebarContent}
      />
      {/* ── Main Shell ── */}
      <div className={`flex-1 flex flex-col min-h-screen min-h-dvh h-screen h-dvh min-w-0 transition-[padding] duration-large ease-move ${desktopSidebarOpen ? 'lg:pl-sidebar' : 'lg:pl-0'}`}>
        <div className="flex flex-col flex-1 h-full min-h-0 min-w-0 overflow-hidden">

          {/* Top Header */}
          <header className="h-[56px] flex-none bg-[var(--color-surface)]/95 border-b border-[var(--color-border)] flex items-center justify-between px-3 sm:px-6 sticky top-0 z-50 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)]">
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-expanded={desktop ? desktopSidebarOpen : mobileSidebarOpen}
                aria-controls={desktop ? 'company-sidebar' : mobileSidebarOpen ? 'company-mobile-sidebar' : undefined}
                onClick={handleToggleSidebar}
                className="p-1.5 sm:p-2 hover:bg-zinc-100 dark:hover:bg-[#222736] rounded-xl text-zinc-500 dark:text-[#A0A6B5] transition-colors"
                title="Toggle Sidebar"
              >
                <Menu size={20} />
              </button>

              {/* Breadcrumbs + Header Company Display & Switcher */}
              <nav className="hidden sm:flex items-center gap-2 text-xs text-zinc-500 dark:text-[#A0A6B5] font-medium">
                {isSuperAdminGlobal ? (
                  <Link
                    to="/super-admin/dashboard"
                    className="hover:text-primary transition-colors flex items-center gap-1.5 bg-[var(--color-surface-2)] dark:bg-[#1D212C] px-2.5 py-1 rounded-md border border-[var(--color-border)] dark:border-[#2A2F3D] text-[var(--color-text-primary)] dark:text-[#E6E8EE] shadow-2xs"
                  >
                    <LayoutDashboard size={14} className="text-zinc-400 dark:text-[#6B7184]" />
                    Global Console
                  </Link>
                ) : (
                  <div className="relative">
                    <button
                      ref={headerCompanyTriggerRef}
                      type="button"
                      onClick={() => {
                        if (canSwitchTenant) {
                          setHeaderCompanySwitchOpen((prev) => !prev);
                        }
                      }}
                      title={canSwitchTenant ? 'Switch active company' : 'Active company'}
                      className={`flex items-center gap-1.5 bg-[var(--color-surface-2)] dark:bg-[#1D212C] px-2.5 py-1 rounded-md border border-[var(--color-border)] dark:border-[#2A2F3D] text-[var(--color-text-primary)] dark:text-[#E6E8EE] shadow-2xs transition-colors ${canSwitchTenant ? 'hover:border-primary/50 hover:text-primary cursor-pointer' : ''}`}
                    >
                      <Building2 size={14} className="text-zinc-400 dark:text-[#6B7184] shrink-0" />
                      {organization?.name ? (
                        <span className="flex items-center gap-1 truncate max-w-[220px] md:max-w-none">
                          <strong className="capitalize text-zinc-800 dark:text-[#E6E8EE]">{organization.name}</strong>
                          <span className="text-zinc-300 dark:text-zinc-600">/</span>
                          <span>{selectedCompany ? selectedCompany.name : 'Workspace'}</span>
                        </span>
                      ) : (
                        <span>{selectedCompany ? selectedCompany.name : 'Workspace'}</span>
                      )}
                      {canSwitchTenant && (
                        <ChevronDown size={13} className={`text-zinc-400 transition-transform ${headerCompanySwitchOpen ? 'rotate-180' : ''}`} />
                      )}
                    </button>
                    {canSwitchTenant && (
                      <SwitchTenantPopup
                        open={headerCompanySwitchOpen}
                        onClose={() => setHeaderCompanySwitchOpen(false)}
                        placement="top-left"
                        triggerRef={headerCompanyTriggerRef}
                      />
                    )}
                  </div>
                )}
                {breadcrumbs.map((bc, idx) => (
                  <React.Fragment key={bc.key}>
                    <ChevronRight size={14} className="text-zinc-300 dark:text-zinc-600" />
                    {!bc.url || idx === breadcrumbs.length - 1 ? (
                      <span className="text-[var(--color-text-primary)] dark:text-[#E6E8EE] font-bold bg-[var(--color-surface-2)] dark:bg-[#1D212C] border border-[var(--color-border)] px-2 py-1 rounded-md">{bc.label}</span>
                    ) : (
                      <Link to={bc.url} className="hover:text-primary transition-colors px-2 py-1 rounded-md hover:bg-zinc-50 dark:hover:bg-[#222736] dark:text-[#A0A6B5] dark:hover:text-[#E6E8EE]">
                        {bc.label}
                      </Link>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            {/* Global Account Search */}
            <div className="hidden md:flex items-center flex-1 max-w-sm mx-4">
              <SearchAccount className="w-full" />
            </div>

            <div className="flex items-center gap-0.5 sm:gap-3">
              {/* Subtle Trial / Subscription Status Indicator Badge */}
              {isTrial && (
                <Link
                  to="/subscription"
                  title="View Subscription Details"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 transition-colors shrink-0 shadow-sm"
                >
                  <Clock size={12} className="text-emerald-600" />
                  <span className="hidden sm:inline">Trial • {daysRemaining !== null ? `${daysRemaining} days remaining` : 'Active'}</span>
                  <span className="sm:hidden">Trial • {daysRemaining !== null ? `${daysRemaining}d` : 'Active'}</span>
                </Link>
              )}
              {isReadOnly && (
                <Link
                  to="/subscription"
                  title="Trial Expired • Read-Only Mode"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors shrink-0 shadow-sm"
                >
                  <AlertTriangle size={12} className="text-amber-600" />
                  <span className="hidden sm:inline">Trial Expired • Read-Only</span>
                  <span className="sm:hidden">Read-Only</span>
                </Link>
              )}
              {isBlocked && (
                <div
                  title="Account Access Restricted"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 shrink-0"
                >
                  <ShieldAlert size={12} className="text-rose-600" />
                  <span className="hidden sm:inline">Access Restricted</span>
                  <span className="sm:hidden">Restricted</span>
                </div>
              )}
              {isActive && !isTrial && !isSuperAdminGlobal && (
                <Link
                  to="/subscription"
                  title="Subscription Active — All Modules Enabled"
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 transition-colors shrink-0 shadow-xs"
                >
                  <CheckCircle2 size={12} className="text-emerald-600" />
                  <span>Active Plan</span>
                </Link>
              )}

                {/* Keyboard Shortcuts Cheat Sheet (Shift + ?) */}
              <button
                type="button"
                onClick={openHelp}
                aria-label="Keyboard Shortcuts"
                title="Keyboard Shortcuts (Shift + ?)"
                className="hidden sm:flex relative w-8 h-8 sm:w-9 sm:h-9 shrink-0 items-center justify-center rounded-xl transition-colors border hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 border-transparent hover:border-zinc-200 dark:hover:border-zinc-700"
              >
                <Keyboard size={18} />
              </button>

                {/* Company Chat & Quotation Requests Quick Access / Back Toggle */}
              <button
                type="button"
                onClick={toggleChat}
                aria-label={isChatActive ? "Back to previous page" : "Internal Chat & RFQ"}
                title={isChatActive ? "Back to previous page" : "Internal Company Chat & Quotation Requests"}
                className={`relative w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded-xl transition-colors border ${isChatActive
                    ? 'bg-zinc-100 dark:bg-[#222736] text-zinc-900 dark:text-[#E6E8EE] border-zinc-300 dark:border-[#2A2F3D] shadow-xs'
                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 border-transparent hover:border-zinc-200 dark:hover:border-zinc-700'
                  }`}
              >
              <MessageSquare size={18} className={isChatActive ? 'scale-105' : ''} />
            </button>

            {/* Notifications */}
            <NotificationBell companyId={companyId} />

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Company-scoped Settings */}
            <Link
              to={companySettingsPath}
              aria-label="Settings"
              title="Settings"
              className="relative w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-[#222736] text-zinc-500 dark:text-[#A0A6B5] hover:text-zinc-700 dark:hover:text-[#E6E8EE] transition-colors group border border-transparent hover:border-zinc-200 dark:border-[#2A2F3D]"
            >
              <Settings size={18} className="transition-transform duration-300 group-hover:rotate-45" />
            </Link>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                aria-label="User menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex shrink-0 items-center gap-2.5 px-1.5 sm:px-2 py-1.5 hover:bg-zinc-50 dark:hover:bg-[#222736] rounded-xl transition-colors duration-200 border border-transparent hover:border-zinc-200 dark:hover:border-[#2A2F3D] hover:shadow-sm group"
              >
                <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)] text-white font-bold flex items-center justify-center text-xs shadow-sm group-hover:shadow transition-colors">
                  {effectiveUser?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-bold text-zinc-800 dark:text-[#E6E8EE] leading-none">{effectiveUser?.name}</p>
                  <p className="text-[10px] font-medium text-zinc-400 dark:text-[#6B7184] leading-tight mt-0.5 capitalize">{userRole.replace('_', ' ')}</p>
                </div>
                <ChevronDown size={14} className="text-zinc-400 dark:text-[#6B7184] hidden md:block ml-1 group-hover:text-zinc-600 dark:group-hover:text-[#E6E8EE] transition-colors" />
              </button>

              {profileOpen && (
                <>
                  <div aria-hidden="true" className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 top-[110%] w-72 max-w-[calc(100vw-1.5rem)] bg-[var(--color-surface)] dark:bg-[#1D212C] border border-[var(--color-border)] dark:border-[#2A2F3D] rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] py-2 z-40 animate-slide-up origin-top-right">
                    <div className="px-4 py-3.5 border-b border-zinc-100/80 dark:border-[#2A2F3D] mb-2 bg-zinc-50/50 dark:bg-[#161922] mx-2 rounded-xl space-y-1">
                      <p className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] truncate">{effectiveUser?.name || effectiveUser?.fullName || effectiveUser?.username || 'User'}</p>
                      <p className="text-[10px] font-semibold text-zinc-500 dark:text-[#A0A6B5] capitalize truncate">{userRole.replace(/_/g, ' ')}</p>
                      <p className="text-[11px] font-medium text-zinc-400 dark:text-[#6B7184] truncate">{effectiveUser?.email}</p>
                    </div>

                    <div className="px-4 py-2.5 mx-2 rounded-xl bg-zinc-50/80 dark:bg-[#161922] border border-zinc-100/60 dark:border-[#2A2F3D] space-y-1.5 mb-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-zinc-400 dark:text-[#6B7184] uppercase">Company Code</span>
                        <span className="text-[11px] font-medium text-zinc-800 dark:text-[#E6E8EE] font-mono">{effectiveUser?.companyCode || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-zinc-400 dark:text-[#6B7184] uppercase">Employee ID</span>
                        <span className="text-[11px] font-medium text-zinc-800 dark:text-[#E6E8EE] font-mono">{effectiveUser?.empId || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-zinc-400 dark:text-[#6B7184] uppercase">Status</span>
                        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${effectiveUser?.accountStatus === 'ACTIVE' ? 'bg-emerald-50 dark:bg-[#34C38F]/15 text-emerald-700 dark:text-[#34C38F]' : 'bg-red-50 dark:bg-[#F0616D]/15 text-red-700 dark:text-[#F0616D]'}`}>
                          {effectiveUser?.accountStatus === 'ACTIVE' ? 'Active' : (effectiveUser?.accountStatus || '—')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-zinc-400 dark:text-[#6B7184] uppercase">Email</span>
                        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${effectiveUser?.emailStatus === 'VERIFIED' ? 'bg-emerald-50 dark:bg-[#34C38F]/15 text-emerald-700 dark:text-[#34C38F]' : 'bg-amber-50 dark:bg-[#F5B544]/15 text-amber-700 dark:text-[#F5B544]'}`}>
                          {effectiveUser?.emailStatus === 'VERIFIED' ? 'Verified' : (effectiveUser?.emailStatus || '—')}
                        </span>
                      </div>
                    </div>

                    {(selectedCompany || isSuperAdminGlobal) && (
                      <Link
                        to={isSuperAdminGlobal ? '/super-admin/profile' : buildPath('profile')}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] hover:bg-zinc-50 dark:hover:bg-[#222736] hover:text-primary transition-colors mx-1 rounded-lg"
                      >
                        <User size={15} />
                        My Profile
                      </Link>
                    )}

                    <Link
                      to={companySettingsPath}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] hover:bg-zinc-50 dark:hover:bg-[#222736] hover:text-primary transition-colors mx-1 rounded-lg"
                    >
                      <Settings size={15} />
                      Settings
                    </Link>

                    {selectedCompany && canSwitchTenant && (
                      <button
                        type="button"
                        onClick={() => { setProfileOpen(false); setSwitchTenantPopupOpen(true); }}
                        className="w-[calc(100%-8px)] flex items-center gap-3 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] hover:bg-zinc-50 dark:hover:bg-[#222736] hover:text-primary transition-colors text-left mx-1 rounded-lg cursor-pointer"
                      >
                        <Building2 size={15} />
                        Switch Tenant
                      </button>
                    )}

                    <Link
                      to="/subscription"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] hover:bg-zinc-50 dark:hover:bg-[#222736] hover:text-primary transition-colors mx-1 rounded-lg"
                    >
                      <CreditCard size={15} />
                      Subscription & Plan
                    </Link>

                    <div className="border-t border-zinc-100 dark:border-[#2A2F3D] mt-2 pt-2 px-1">
                      <button
                        onClick={handleLogout}
                        className="w-[calc(100%-8px)] flex items-center gap-3 px-3 py-2.5 text-xs font-semibold text-red-600 dark:text-[#F0616D] hover:bg-red-50 dark:hover:bg-[#F0616D]/15 hover:text-red-700 transition-colors text-left mx-1 rounded-lg"
                      >
                        <LogOut size={15} />
                        Log Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
        </div>
      </header>

      <SubscriptionNoticeBanner />

      <main className={`flex-1 min-h-0 min-w-0 flex flex-col bg-[var(--color-bg-base)] overscroll-contain touch-scroll ${isFullHeightPage ? 'overflow-hidden p-0' : 'overflow-x-hidden overflow-y-auto'}`} >
        <div className={`w-full flex-1 flex flex-col min-w-0 ${isFullHeightPage ? 'h-full min-h-0' : 'min-h-full max-w-[2560px] 5xl:max-w-[3200px] mx-auto'}`}>
          <div className={`flex-1 flex flex-col min-w-0 ${isFullHeightPage ? 'min-h-0' : ''}`}>
            <ErrorBoundary>
              <Suspense fallback={<RouteLoading />}>
                <Outlet context={{ accessibleModuleKeys, accessLoading, companyModulesData, authContext, isOwner: isOwnerUser }} />
              </Suspense>
            </ErrorBoundary>
          </div>
          {!isFullHeightPage && (
            null
          )}
        </div>
      </main>
    </div>
      </div >

    <ToastNotification />

    </div >
  )
}

