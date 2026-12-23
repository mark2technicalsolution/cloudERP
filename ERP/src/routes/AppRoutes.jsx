import { workspacePath } from './workspace.js';
import React, { lazy, Suspense, useState, useEffect } from "react";
import { Routes, Route, Link, Navigate, useLocation, useOutletContext, useParams, useNavigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";
import AuthLayout from "../layouts/AuthLayout";
const CompanyLayout = lazy(() => import("../layouts/CompanyLayout"));
const AccountantLayout = lazy(() => import("../layouts/AccountantLayout"));
const OwnerLayout = lazy(() => import("../layouts/OwnerLayout"));
const AppShellLayout = lazy(() => import("../layouts/AppShellLayout"));
const PurchaseModuleLayout = lazy(() => import("../components/common/PurchaseModuleLayout"));
import { SharedAccountsRoutes } from "./SharedAccountsRoutes";
import { SharedInventoryRoutes } from "./SharedInventoryRoutes";
import { SharedCrmRoutes } from "./SharedCrmRoutes";
import SharedCompanyRoutes from "./SharedCompanyRoutes";
import { getModuleDashboardPath, getPostLoginRedirectPath } from "../utils/moduleAccess";
import { useRBAC, parseJwt, extractRoleFromToken } from "../utils/rbac";
import { consumeSessionQuery, splitSessionQuery } from "../utils/sessionQuery";
import { getCookie, clearLegacyAuthCookies } from "../utils/cookieHelper";
import { useAppSelector, useAppDispatch } from "../app/hooks";
import { selectIsRehydrated } from "../features/hydration/hydrationSlice";
import { selectIsAuthenticated, selectCurrentUser, selectSessionStatus, selectAuthContext, setCredentials, setSessionStatus, selectOrganization } from "../features/auth/authSlice";
import { setSelectedCompany } from "../features/company-management/companySlice";
import { useGetMeQuery, useSsoGetMeQuery } from "../features/auth/services/authApi";
import { useGetOrganizationAppearanceQuery } from "../features/theme/services/themeApi";
import { setOrganizationId, applyAllAppearanceSettings } from "../features/theme/themeSlice";
import { applyLandingSageTheme, isPublicLandingPath } from "../features/theme/themePresets";
import WorkspaceLandingRedirect from "./WorkspaceLandingRedirect";
import AccountRedirectHandler from "./AccountRedirectHandler";
import RouteLoading from "./RouteLoading";
import ScrollToTop from "./ScrollToTop";
import { RootIndexHandler, CompanyEntryRedirect } from "./RouteRedirects";
import { SidebarProvider } from "../layouts/SidebarContext";
import { triggerAutoCheckIn, getBrowserGeoCoordinates } from "../api/hr/hr.api";
import { hasHrModuleEntitlement } from "../features/hr/utils/hrEntitlement";




import {
  Login,
  AdminLogin,
  ForgotPassword,
  ResetPassword,
  VerifyEmail,
  Register,
  AuthCallback,
  QuotationAcceptancePage,
  NotAuthorized,
  NotFound,
  LandingPage,
  TrialSignupPage,
  PrivacyPolicyPage,
  TermsOfServicePage,
  DataDeletionPage,
  SubscriptionPage,
  CompanySelect,
  CompanyList,
  CompanyModules,
  CompanyModuleManagement,
  CompanyModuleDetailsPage,
  OrganizationList,
  OrganizationDetails,
  ProvisionOrganization,
  PlatformWorkflowTemplatesPage,
  PlatformRoleTemplatesPage,
  GlobalIntegrationProvidersPage,
  GlobalCrmDefaultsPage,
  PlatformUserManualPage,
  SuperAdminSettingsPage,
  Dashboard,
  SuperAdminDashboard,
  AccountDashboard,
  AdminDashboard,
  OwnerDashboard,
  SystemLogsPage,
  UserList,
  UserDetails,
  RoleList,
  ModuleList,
  FeatureList,
  PermissionList,
  RolePermissionsSettings,
  UserPermissionsSettings,
  ModuleDetails,
  ModuleRoutesList,
  PortalAccess,
  SessionList,
  CompanyDashboard,
  CompanyDetails,
  FinanceDashboard,
  GeneralLedger,
  AccountsPayable,
  ExpenseTracking,
  BudgetManagement,
  GstReportPage,
  ExportReportsPage,
  Gstr2bHistoryPage,
  FinancialReports,
  CreditNotes,
  CreditNoteDetails,
  DebitNotes,
  DebitNoteDetails,
  ReceiptVouchers,
  ReceiptVoucherDetails,
  AccountCategories,
  AccountCategoryDetails,
  AccountGroups,
  AccountGroupDetails,
  ChartOfAccounts,
  LedgerDetails,
  TrialBalance,
  ProfitLoss,
  BalanceSheet,
  JournalEntries,
  JournalEntryDetails,
  JournalLines,
  JournalLineDetails,
  JournalLinesByJournal,
  JournalLinesByAccount,
  LedgerView,
  BankAccounts,
  BankAccountDetails,
  BankTransactions,
  BankTransactionDetails,
  ApPayments,
  ApPaymentDetails,
  BankReconciliation,
  BankLedger,
  BudgetHeaders,
  BudgetLines,
  FiscalYears,
  AccountingPeriods,
  AccountingPeriodDetails,
  GstSlabs,
  GstSlabDetails,
  HsnSac,
  HsnSacDetails,
  FiscalYearDetails,
  BudgetHeaderDetails,
  BudgetLineDetails,
  BudgetVarianceReport,
  HsnReport,
  SacReport,
  GstStateMaster,
  GstStateMasterDetails,
  GstRegistrations,
  GstRegistrationsDetails,
  HRDashboard,
  EmployeeProfile,
  EmployeeList,
  AttendancePage,
  LeaveManagement,
  PayrollPage,
  RecruitmentPage,
  PerformanceReview,
  ShiftScheduling,
  WorkflowManagementPage,
  ApprovalRequestsPage,
  DynamicWorkflowPage,
  AutomationListPage,
  AutomationEditorPage,
  AutomationExecutionsPage,
  AutomationExecutionDetailPage,
  SalesCRMDashboard,
  CustomerManagement,
  CustomerDetails,
  LeadTracking,
  QuotationsPage,
  QuotationDetails,
  SalesOrders,
  CustomerCommunication,
  SalesAnalytics,
  SalesInvoices,
  SalesInvoiceDetails,
  PurchaseDashboard,
  VendorManagement,
  VendorDetails,
  PurchaseRequests,
  PurchaseRequisitionDetail,
  PurchaseRequisitionForm,
  PurchaseRequisitionStandalone,
  RFQs,
  RFQForm,
  RFQDetail,
  PurchaseOrders,
  PurchaseOrderCreate,
  PurchaseOrderDetails,
  SupplierQuotations,
  SupplierQuotationForm,
  SupplierQuotationStandalone,
  SupplierQuotationDetail,
  QuotationComparison,
  GoodsReceipts,
  ApprovalWorkflow,
  PaymentVouchers,
  PaymentVoucherDetails,
  APInvoices,
  APInvoiceDetails,
  APPayments,
  ManufacturingDashboard,
  ProductionPage,
  BatchesPage,
  ReportsPage,
  ReceivablesReport,
  PayablesReport,
  CashFlow,
  GstReports,
  SettingsPage,
  OrganizationSettingsPage,
  AccountWorkflow,
  ProfilePage,
  AuditLogsPage,
  GeneralSettings,
  SecuritySettings,
  NotificationsSettings,
  IntegrationsSettings,
  AuditLogsSettings,
  PreferencesSettings,
  AppearanceSettings,
  UserManualGuidePage,
  SubscriptionPlansSettings,
  InventorySettingsPage,
  WorkflowSettingsPage,
  CrmSettingsPage,
  SalesSettings,
} from "./routePages";


function OrgRedirect() {
  const { organizationCode } = useParams();
  return <Navigate to={`/o/${encodeURIComponent(organizationCode || '')}/login`} replace />;
}

function CompanyRedirect() {
  const { companyCode } = useParams();
  return <Navigate to={`/c/${encodeURIComponent(companyCode || '')}/login`} replace />;
}

function CompanyGstRedirect() {
  const { companyId } = useParams();
  return <Navigate to={`/company/${encodeURIComponent(companyId || '')}/accounts/reports/gst/gstr1`} replace />;
}

function CompanyWorkflowRedirect() {
  const { companyId } = useParams();
  return <Navigate to={`/company/${encodeURIComponent(companyId || '')}/workflows`} replace />;
}

function CompanyWorkflowApprovalsRedirect() {
  const { companyId } = useParams();
  return <Navigate to={`/company/${encodeURIComponent(companyId || '')}/workflows/approvals`} replace />;
}

function CompanyProfileRedirect() {
  const { companyId } = useParams();
  return <Navigate to={`/company/${encodeURIComponent(companyId || '')}/profile`} replace />;
}

function CompanySettingsRedirect({ sub = 'general' }) {
  const { companyId } = useParams();
  return <Navigate to={`/company/${encodeURIComponent(companyId || '')}/settings/${sub}`} replace />;
}

// Reuse the same permission gate for direct, settings and company aliases.
const rolePermissionsPage = <ProtectedRoute module="ROLE"><RolePermissionsSettings /></ProtectedRoute>;
const permissionListPage = <ProtectedRoute module="PERMISSION"><PermissionList /></ProtectedRoute>;
const roleListPage = <ProtectedRoute module="ROLE"><RoleList /></ProtectedRoute>;
const auditSettingsPage = <ProtectedRoute module="AUDIT_LOGS"><AuditLogsSettings /></ProtectedRoute>;

// Strip session parameters before the auth bootstrap, route guards or return-to
// handling can copy the original URL. Never put credentials in router state.
export default function AppRoutes() {
  const location = useLocation();
  const navigate = useNavigate();
  const authenticated = useAppSelector(selectIsAuthenticated);
  const query = React.useMemo(() => splitSessionQuery(location), [location]);

  useEffect(() => {
    if (!query) return;
    consumeSessionQuery(query, token => {
      // Retain legacy JWT links without replacing an active staff session.
      if (authenticated || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || !parseJwt(token)) return;
      try {
        const secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = 'ACCESS_TOKEN=' + token + '; path=/; SameSite=Lax' + secure;
        clearLegacyAuthCookies();
      } catch {
        // Storage may be unavailable. Continue to normal session validation.
      }
    }, target => navigate(target, { replace: true, state: location.state }));
  }, [query, authenticated, navigate, location.state]);

  return query ? <RouteLoading /> : <SessionRoutes />;
}

function SessionRoutes() {
  const isRehydrated = useAppSelector(selectIsRehydrated);
  const sessionStatus = useAppSelector(selectSessionStatus);
  const currentUser = useAppSelector(selectCurrentUser);
  const dispatch = useAppDispatch();

  // Trigger getMe when rehydrated to validate httpOnly session
  const cookieToken = getCookie('ACCESS_TOKEN') || getCookie('auth_token') || getCookie('access_token') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('ACCESS_TOKEN') || localStorage.getItem('auth_token')) : null);

  // Decode credentials from ACCESS_TOKEN cookie on startup if currentUser is null
  React.useEffect(() => {
    if (isRehydrated && !currentUser && cookieToken) {
      const decoded = parseJwt(cookieToken);
      if (decoded) {
        const role = extractRoleFromToken(cookieToken, decoded);
        const user = { ...decoded, role };
        dispatch(setCredentials({
          user,
        }));
        if (decoded.companyCode || decoded.companyId) {
          dispatch(setSelectedCompany({
            id: decoded.companyCode || decoded.companyId,
            name: decoded.companyName || 'Assigned Company',
            code: decoded.companyCode || decoded.companyId
          }));
        }
      }
    }
  }, [isRehydrated, currentUser, cookieToken, dispatch]);

  const location = useLocation();
  // Normalize current pathname relative to router basename (/erp)
  const rawPath = location.pathname || (typeof window !== 'undefined' ? window.location.pathname : '');
  const currentPath = rawPath.replace(/^(\/erp)+/i, '') || '/';

  // Any route that is not explicitly public is treated as protected
  const isPublicPage =
    currentPath === '/' ||
    currentPath === '/landing' ||
    currentPath === '/try-free' ||
    currentPath === '/privacy-policy' ||
    currentPath === '/terms-of-service' ||
    currentPath === '/data-deletion' ||
    currentPath === '/modules' ||
    currentPath === '/admin-login' ||
    currentPath === '/403' ||
    currentPath.startsWith('/o/') ||
    currentPath.startsWith('/c/') ||
    currentPath.includes('/login') ||
    currentPath.includes('/callback') ||
    currentPath.startsWith('/forgot-password') ||
    currentPath.startsWith('/reset-password') ||
    currentPath.startsWith('/set-password') ||
    currentPath.startsWith('/verify-email') ||
    currentPath.startsWith('/register') ||
    currentPath.startsWith('/quotation/accept');

  const isOnProtectedPage = !isPublicPage;

  // Global ERP Shell auth: always use SSO /me as the single canonical auth source.
  const hasAuthToken = !!cookieToken || !!currentUser;
  const shouldSkipSso = !isRehydrated || (isPublicPage && !hasAuthToken);

  // If rehydration finished on a public page with no tokens, mark unauthenticated cleanly
  React.useEffect(() => {
    if (isRehydrated && !hasAuthToken && sessionStatus === 'idle') {
      dispatch(setSessionStatus('unauthenticated'));
    }
  }, [isRehydrated, hasAuthToken, sessionStatus, dispatch]);

  const { isLoading: isSsoLoading, isFetching: isSsoFetching } = useSsoGetMeQuery(undefined, {
    skip: shouldSkipSso,
  });

  // Global Organization Appearance Synchronization (Multi-Tenant Theme Isolation)
  const currentOrg = useAppSelector(selectOrganization);
  const authContext = useAppSelector(selectAuthContext);
  const activeOrgId = currentOrg?.id;
  const activeCompanyId = authContext?.activeCompanyId;
  const currentUserId = authContext?.user?.id || authContext?.user?.userId;
  const hasHrModule = hasHrModuleEntitlement(authContext);

  React.useEffect(() => {
    if (sessionStatus !== "authenticated" || isPublicPage || !activeCompanyId || !hasHrModule) {
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const guardKey = `erp_hr_auto_checkin_${activeCompanyId}_${currentUserId || "me"}_${today}`;
    const statusKey = `erp_hr_auto_checkin_status_${activeCompanyId}_${today}`;
    try {
      if (window.sessionStorage.getItem(guardKey)) return;
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    (async () => {
      try {
        const coords = await getBrowserGeoCoordinates();
        if (cancelled) return;
        const res = await triggerAutoCheckIn(activeCompanyId, coords);
        if (cancelled || !res) return;
        try {
          window.sessionStorage.setItem(statusKey, JSON.stringify(res));
          const isTerminal =
            res.checkedIn === true ||
            res.alreadyCheckedIn === true ||
            res.reason === "NO_EMPLOYEE_PROFILE" ||
            res.reason === "HR_MODULE_NOT_SUBSCRIBED";
          if (isTerminal) {
            window.sessionStorage.setItem(guardKey, "1");
          }
        } catch {
          // ignore storage errors
        }
      } catch {
        // silent best-effort
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionStatus, isPublicPage, activeCompanyId, currentUserId, hasHrModule]);

  const resolvedTheme = useAppSelector((s) => s.theme?.resolvedTheme || 'light');
  const shouldSkipAppearance = !activeOrgId || isPublicPage;
  const { data: orgAppearance } = useGetOrganizationAppearanceQuery(
    activeOrgId ? { organizationId: activeOrgId } : undefined,
    {
      skip: shouldSkipAppearance,
    }
  );

  // Sync organization appearance only when org context, ERP/public boundary, or backend appearance changes
  // (never re-apply stale backend appearanceMode on every internal route navigation)
  React.useEffect(() => {
    if (activeOrgId && !isPublicPage) {
      if (orgAppearance) {
        dispatch(applyAllAppearanceSettings({ ...orgAppearance, orgId: activeOrgId, _preserveUserMode: true }));
      } else {
        dispatch(setOrganizationId(activeOrgId));
      }
    }
  }, [activeOrgId, isPublicPage, orgAppearance, dispatch]);

  // Keep public landing pages on the Slate/Sage landing palette while respecting user's light/dark mode
  React.useEffect(() => {
    if (isPublicPage && isPublicLandingPath(currentPath)) {
      applyLandingSageTheme(resolvedTheme);
    }
  }, [isPublicPage, currentPath, resolvedTheme]);

  const [authTimedOut, setAuthTimedOut] = React.useState(false);

  // Fallback safety timeout: If waiting for auth exceeds 10 seconds, timeout and release gate
  React.useEffect(() => {
    let timer;
    if (isOnProtectedPage && (isSsoLoading || isSsoFetching || sessionStatus === 'checking' || sessionStatus === 'idle')) {
      timer = setTimeout(() => {
        setAuthTimedOut(true);
      }, 10000);
    } else {
      setAuthTimedOut(false);
    }
    return () => clearTimeout(timer);
  }, [isOnProtectedPage, isSsoLoading, isSsoFetching, sessionStatus]);

  // Never render routes or route guards while auth initialization is in progress on PROTECTED pages.
  // On PUBLIC pages (e.g. /login, /o/:organizationCode/login), the page MUST render immediately.
  const isAuthWaiting = !authTimedOut && (!isRehydrated || (isOnProtectedPage && (isSsoLoading || isSsoFetching || sessionStatus === 'checking' || sessionStatus === 'idle')));

  if (isAuthWaiting) {
    return <RouteLoading />;
  }

  return (
    <Suspense fallback={<RouteLoading />}>
      <ScrollToTop />
      <SidebarProvider>
        <Routes>
          {/* ── PUBLIC SAAS LANDING & TRIAL SIGNUP ── */}
          <Route path="/" element={<RootIndexHandler />} />
          <Route path="/landing" element={<LandingPage />} />
          <Route path="/try-free" element={<TrialSignupPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          <Route path="/data-deletion" element={<DataDeletionPage />} />

          {/* ── PUBLIC (Auth Layout) ── */}
          <Route element={<AuthLayout />}>
            <Route path="/o/:organizationCode/login" element={<Login />} />
            <Route path="/o/:organizationCode" element={<OrgRedirect />} />
            <Route path="/c/:companyCode/login" element={<Login />} />
            <Route path="/c/:companyCode" element={<CompanyRedirect />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/modules" element={<Navigate to="/" replace />} />
            <Route path="/:moduleCode/login" element={<Navigate to="/" replace />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/account/callback" element={<AuthCallback />} />
            <Route path="/accounts/callback" element={<AuthCallback />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/forgot-password/:token" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/set-password" element={<ResetPassword />} />
            <Route path="/set-password/:token" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/register" element={<Register />} />
            <Route path="/403" element={<NotAuthorized />} />
          </Route>

          {/* ── STANDALONE FULL-SCREEN: Public Quotation Acceptance & Verification ── */}
          <Route path="/quotation/accept/:token" element={<QuotationAcceptancePage />} />

          {/* ── STANDALONE FULL-SCREEN: New Purchase Requisition (no app shell) ── */}
          <Route
            path="/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounts/transactions/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounts/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchases/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/:companyId/accounts/transactions/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={true}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/:companyId/accounts/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={true}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/:companyId/purchases/purchase-requisitions/new"
            element={
              <ProtectedRoute requireCompany={true}>
                <PurchaseRequisitionStandalone />
              </ProtectedRoute>
            }
          />

          {/* ── STANDALONE FULL-SCREEN: New Supplier Quotation (no app shell) ── */}
          <Route
            path="/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounts/transactions/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounts/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchases/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={false}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/:companyId/accounts/transactions/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={true}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/:companyId/accounts/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={true}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/:companyId/purchases/supplier-quotations/new"
            element={
              <ProtectedRoute requireCompany={true}>
                <SupplierQuotationStandalone />
              </ProtectedRoute>
            }
          />

          {/* ── COMPANY SELECTION ── */}
          <Route
            path="/company-select"
            element={
              <CompanySelect />
            }
          />

          {/* ── WORKSPACE (Common ERP Shell) ─────────────────────────────────
            Landing route dynamically derived from SSO /me authorization context.
            If 0 modules: NoModuleAccessView.
            If 1 module: direct open inside shell.
            If multiple modules: primary authorized module inside shell.
        ── */}
          <Route
            path="/workspace"
            element={
              <ProtectedRoute requireCompany={false}>
                <WorkspaceLandingRedirect />
              </ProtectedRoute>
            }
          />

          {/* ── UNIFIED APP SHELL ROUTES (Persistent Layout: Owner / Accountant / Tenant) ── */}
          <Route
            element={
              <ProtectedRoute requireCompany={false}>
                <AppShellLayout />
              </ProtectedRoute>
            }
          >
            {/* Owner workspace routes */}
            <Route path="/owner" element={<Navigate to="/owner/dashboard" replace />} />
            <Route path="/owner/dashboard" element={<OwnerDashboard />} />
            <Route path="/owner/companies" element={<CompanyList />} />
            <Route path="/owner/companies/:id" element={<CompanyDetails />} />
            <Route path="/owner/users" element={<Navigate to="/users" replace />} />
            <Route path="/owner/modules" element={<Navigate to="/owner/dashboard" replace />} />
            <Route path="/owner/modules/finance" element={<Navigate to="/accounts/dashboard" replace />} />
            <Route path="/owner/modules/inventory" element={<Navigate to="/inventory/dashboard" replace />} />
            <Route path="/owner/modules/sales" element={<Navigate to="/crm/dashboard" replace />} />
            <Route path="/owner/modules/purchasing" element={<Navigate to="/purchase-requisitions" replace />} />
            <Route path="/owner/workflows" element={<Navigate to="/workflows" replace />} />
            <Route path="/owner/workflow" element={<Navigate to="/workflows" replace />} />
            <Route path="/owner/settings" element={<OrganizationSettingsPage />} />
            <Route path="/owner/settings/:section" element={<OrganizationSettingsPage />} />
            <Route path="/owner/settings/organization" element={<OrganizationSettingsPage />} />
            <Route path="/owner/organization" element={<OrganizationSettingsPage />} />
            <Route path="/organization/settings" element={<OrganizationSettingsPage />} />
            <Route path="/owner/subscription" element={<SubscriptionPage />} />
            <Route path="/owner/settings/appearance" element={<OrganizationSettingsPage />} />
            <Route path="/owner/appearance" element={<Navigate to="/owner/settings/appearance" replace />} />
            <Route path="/owner/roles" element={<Navigate to="/owner/settings/roles" replace />} />
            <Route path="/owner/permissions" element={<Navigate to="/owner/settings/permissions" replace />} />
            <Route path="/owner/settings/subscription" element={<Navigate to="/subscription" replace />} />
            <Route path="/owner/profile" element={<Navigate to="/profile" replace />} />
            <Route path="/organization/dashboard" element={<Navigate to="/owner/dashboard" replace />} />

            {/* Accounts & Finance */}
            <Route path="/accounts" element={<Navigate to="/accounts/dashboard" replace />} />
            <Route path="/accounts/dashboard" element={<ProtectedRoute module="ACCOUNTS"><AccountDashboard /></ProtectedRoute>} />
            {SharedAccountsRoutes({ prefix: "accounts/" })}
            {SharedAccountsRoutes({ prefix: "" })}
            <Route path="/accounts/profile" element={<ProfilePage />} />
            <Route path="/accounts/settings" element={<SettingsPage />} />
            <Route path="/account/*" element={<AccountRedirectHandler />} />
            <Route path="/account" element={<Navigate to="/accounts/dashboard" replace />} />

            {/* Inventory */}
            <Route path="/inventory" element={<Navigate to="/inventory/dashboard" replace />} />
            {SharedInventoryRoutes({ prefix: "" })}
            {SharedInventoryRoutes({ prefix: "inventory/" })}


            {/* Direct Procurement Routes */}
            <Route element={<PurchaseModuleLayout />}>
              <Route path="/purchase-requisitions" element={<ProtectedRoute module="PURCHASE_REQUISITIONS"><PurchaseRequests /></ProtectedRoute>} />
              <Route path="/purchase-requisitions/new" element={<ProtectedRoute module="PURCHASE_REQUISITIONS"><PurchaseRequisitionForm /></ProtectedRoute>} />
              <Route path="/purchase-requisitions/:id" element={<ProtectedRoute module="PURCHASE_REQUISITIONS"><PurchaseRequisitionDetail /></ProtectedRoute>} />
              <Route path="/purchase-requisitions/:id/edit" element={<ProtectedRoute module="PURCHASE_REQUISITIONS"><PurchaseRequisitionForm /></ProtectedRoute>} />
              <Route path="/rfqs" element={<ProtectedRoute module="PURCHASE_ORDERS"><RFQs /></ProtectedRoute>} />
              <Route path="/rfqs/new" element={<ProtectedRoute module="PURCHASE_ORDERS"><RFQForm /></ProtectedRoute>} />
              <Route path="/rfqs/:id" element={<ProtectedRoute module="PURCHASE_ORDERS"><RFQDetail /></ProtectedRoute>} />
              <Route path="/rfqs/:id/edit" element={<ProtectedRoute module="PURCHASE_ORDERS"><RFQForm /></ProtectedRoute>} />
              <Route path="/supplier-quotes" element={<ProtectedRoute module="PURCHASE_ORDERS"><SupplierQuotations /></ProtectedRoute>} />
              <Route path="/purchase-quotations" element={<ProtectedRoute module="PURCHASE_ORDERS"><SupplierQuotations /></ProtectedRoute>} />
              <Route path="/supplier-quotations" element={<ProtectedRoute module="PURCHASE_ORDERS"><SupplierQuotations /></ProtectedRoute>} />
              <Route path="/supplier-quotations/new" element={<ProtectedRoute module="PURCHASE_ORDERS"><SupplierQuotationForm /></ProtectedRoute>} />
              <Route path="/supplier-quotations/:id" element={<ProtectedRoute module="PURCHASE_ORDERS"><SupplierQuotationDetail /></ProtectedRoute>} />
              <Route path="/supplier-quotations/:id/edit" element={<ProtectedRoute module="PURCHASE_ORDERS"><SupplierQuotationForm /></ProtectedRoute>} />
              <Route path="/supplier-quotations/compare/:rfqId" element={<ProtectedRoute module="PURCHASE_ORDERS"><QuotationComparison /></ProtectedRoute>} />
              <Route path="/purchase-orders" element={<ProtectedRoute module="PURCHASE_ORDERS"><PurchaseOrders /></ProtectedRoute>} />
              <Route path="/purchase-orders/new" element={<ProtectedRoute module="PURCHASE_ORDERS"><PurchaseOrderCreate /></ProtectedRoute>} />
              <Route path="/purchase-orders/:id" element={<ProtectedRoute module="PURCHASE_ORDERS"><PurchaseOrderDetails /></ProtectedRoute>} />
              <Route path="/goods-receipts" element={<ProtectedRoute module="GOODS_RECEIPTS"><GoodsReceipts /></ProtectedRoute>} />
              <Route path="/purchase-invoices" element={<ProtectedRoute module="PURCHASE_INVOICES"><APInvoices /></ProtectedRoute>} />
              <Route path="/purchase-invoices/:id" element={<ProtectedRoute module="PURCHASE_INVOICES"><APInvoiceDetails /></ProtectedRoute>} />
              <Route path="/payments" element={<ProtectedRoute module="PAYMENT_VOUCHERS"><APPayments /></ProtectedRoute>} />
            </Route>

            {/* Direct Workflow & Approvals Routes */}
            <Route path="/workflows" element={<ProtectedRoute module="WORKFLOW"><WorkflowManagementPage /></ProtectedRoute>} />
            <Route path="/workflows/approvals" element={<ProtectedRoute module="APPROVAL_REQUESTS"><ApprovalRequestsPage /></ProtectedRoute>} />
            <Route path="/workflows/transactions/:transactionId" element={<ProtectedRoute module="WORKFLOW"><DynamicWorkflowPage /></ProtectedRoute>} />
            <Route path="/workflows/document/:documentType/:documentId" element={<ProtectedRoute module="WORKFLOW"><DynamicWorkflowPage /></ProtectedRoute>} />
            <Route path="/workflow" element={<Navigate to="/workflows" replace />} />
            <Route path="/workflow/approvals" element={<Navigate to="/workflows/approvals" replace />} />

            {/* Visual Automation Builder Routes */}
            <Route path="/automation" element={<ProtectedRoute module="WORKFLOW"><AutomationListPage /></ProtectedRoute>} />
            <Route path="/automation/workflows" element={<ProtectedRoute module="WORKFLOW"><AutomationListPage /></ProtectedRoute>} />
            <Route path="/automation/workflows/:workflowId" element={<ProtectedRoute module="WORKFLOW"><AutomationEditorPage /></ProtectedRoute>} />
            <Route path="/automation/executions" element={<ProtectedRoute module="WORKFLOW"><AutomationExecutionsPage /></ProtectedRoute>} />
            <Route path="/automation/executions/:executionId" element={<ProtectedRoute module="WORKFLOW"><AutomationExecutionDetailPage /></ProtectedRoute>} />
            <Route path="/automation/:id" element={<ProtectedRoute module="WORKFLOW"><AutomationEditorPage /></ProtectedRoute>} />

            {/* Tenant Core Pages */}
            <Route path="/modules" element={<CompanyModules />} />
            <Route path="/modules/:id" element={<ModuleDetails />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/company-dashboard" element={<CompanyDashboard />} />
            <Route path="/subscription" element={<SubscriptionPage />} />

            {/* All other shared company routes (HR, Manufacturing, etc.) */}
            {SharedCompanyRoutes({ prefix: "" })}

            {/* SSO & Administration */}
            <Route path="/admin" element={<ProtectedRoute module="SSO"><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/system-logs" element={<ProtectedRoute module="SSO"><SystemLogsPage /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute module="USER"><UserList /></ProtectedRoute>} />
            <Route path="/users/:id" element={<ProtectedRoute module="USER"><UserDetails /></ProtectedRoute>} />
            <Route path="/roles" element={roleListPage} />
            <Route path="/portal-access" element={<ProtectedRoute module="PORTAL_ACCESS"><PortalAccess /></ProtectedRoute>} />
            <Route path="/sessions" element={<ProtectedRoute module="SESSION"><SessionList /></ProtectedRoute>} />
            <Route path="/security/roles" element={rolePermissionsPage} />
            <Route path="/roles/permissions" element={rolePermissionsPage} />
            <Route path="/security/users" element={<ProtectedRoute module="USER"><Navigate to="/settings/security/roles" replace /></ProtectedRoute>} />
            <Route path="/security/features" element={<ProtectedRoute module="FEATURE"><FeatureList /></ProtectedRoute>} />
            <Route path="/security/permissions" element={permissionListPage} />
            <Route path="/features" element={<ProtectedRoute module="FEATURE"><FeatureList /></ProtectedRoute>} />

            {/* Settings */}
            <Route path="/settings" element={<Navigate to="/settings/general" replace />} />
            <Route path="/settings/general" element={<GeneralSettings />} />
            <Route path="/settings/security" element={<SecuritySettings />} />
            <Route path="/settings/security/features" element={<FeatureList />} />
            <Route path="/settings/security/permissions" element={permissionListPage} />
            <Route path="/settings/security/roles" element={rolePermissionsPage} />
            <Route path="/settings/security/users" element={<Navigate to="/settings/security/roles" replace />} />
            <Route path="/settings/notifications" element={<NotificationsSettings />} />
            <Route path="/settings/integrations" element={<IntegrationsSettings />} />
            <Route path="/settings/audit-logs" element={auditSettingsPage} />
            <Route path="/settings/preferences" element={<PreferencesSettings />} />
            <Route path="/settings/appearance" element={<AppearanceSettings />} />
            <Route path="/settings/guide" element={<UserManualGuidePage />} />
            <Route path="/settings/themes" element={<Navigate to="/settings/appearance" replace />} />
            <Route path="/settings/appearance-themes" element={<Navigate to="/settings/appearance" replace />} />
            <Route path="/settings/plans" element={<SubscriptionPlansSettings />} />
            <Route path="/settings/roles" element={<Navigate to="/settings/security/roles" replace />} />
            <Route path="/settings/users" element={<Navigate to="/settings/security/roles" replace />} />
            <Route path="/settings/features" element={<Navigate to="/settings/security/features" replace />} />
            <Route path="/settings/permissions" element={<Navigate to="/settings/security/permissions" replace />} />
            <Route path="/settings/sales" element={<SalesSettings />} />
            <Route path="/settings/account" element={<SalesSettings />} />
            <Route path="/settings/inventory" element={<InventorySettingsPage />} />
            <Route path="/settings/workflow" element={<WorkflowSettingsPage />} />
            <Route path="/settings/crm" element={<CrmSettingsPage />} />
            <Route path="/settings/organization" element={<OrganizationSettingsPage />} />
            <Route path="/settings/organization/:section" element={<OrganizationSettingsPage />} />
            <Route path="/settings/my-account" element={<Navigate to="/profile" replace />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* ── SUPERADMIN COMPANY ROUTES ── */}
          <Route
            path="/company/:companyId"
            element={
              <ProtectedRoute requireCompany={true}>
                <CompanyLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<CompanyEntryRedirect />} />
            <Route path="modules" element={<CompanyModules />} />
            <Route path="modules/:id" element={<ModuleDetails />} />
            <Route path="dashboard" element={<Dashboard />} />

            <Route path="company-dashboard" element={<CompanyDashboard />} />
            <Route path="subscription" element={<SubscriptionPage />} />
            <Route path="gst-reports/*" element={<CompanyGstRedirect />} />

            {/* Finance & Accounts Module (Replacing Legacy Finance/Accounting) */}
            {SharedAccountsRoutes({ prefix: "accounts/", company: true })}

            {/* Accounts Masters */}
            {/* Accounts Reports */}
            {/* Legacy Links (To prevent breaking bookmarks / external references) */}
            <Route path="finance/expenses" element={<ExpenseTracking />} />
            <Route
              path="finance/journal-lines"
              element={
                <ProtectedRoute module="GL_JOURNALS">
                  <JournalLines />
                </ProtectedRoute>
              }
            />
            <Route
              path="finance/budget-lines"
              element={
                <ProtectedRoute module="BUDGET_HEADERS">
                  <BudgetLines />
                </ProtectedRoute>
              }
            />
            <Route path="accounting/sales-orders" element={<SalesOrders />} />

            {SharedCompanyRoutes({ prefix: "" })}
            <Route path="workflows" element={<ProtectedRoute module="WORKFLOW"><WorkflowManagementPage /></ProtectedRoute>} />
            <Route path="workflows/approvals" element={<ProtectedRoute module="WORKFLOW_TASKS"><ApprovalRequestsPage /></ProtectedRoute>} />
            <Route path="workflow" element={<CompanyWorkflowRedirect />} />
            <Route path="workflow/approvals" element={<CompanyWorkflowApprovalsRedirect />} />
            <Route path="automation" element={<ProtectedRoute module="WORKFLOW"><AutomationListPage /></ProtectedRoute>} />
            <Route path="automation/workflows" element={<ProtectedRoute module="WORKFLOW"><AutomationListPage /></ProtectedRoute>} />
            <Route path="automation/workflows/:workflowId" element={<ProtectedRoute module="WORKFLOW"><AutomationEditorPage /></ProtectedRoute>} />
            <Route path="automation/executions" element={<ProtectedRoute module="WORKFLOW"><AutomationExecutionsPage /></ProtectedRoute>} />
            <Route path="automation/executions/:executionId" element={<ProtectedRoute module="WORKFLOW"><AutomationExecutionDetailPage /></ProtectedRoute>} />
            <Route path="automation/:id" element={<ProtectedRoute module="WORKFLOW"><AutomationEditorPage /></ProtectedRoute>} />
            <Route
              path="manufacturing/audit"
              element={<AuditLogsPage moduleFilter="Manufacturing" />}
            />

            {/* Admin-only sections */}
            <Route path="admin" element={<ProtectedRoute module="SSO"><AdminDashboard /></ProtectedRoute>} />
            <Route path="admin/system-logs" element={<ProtectedRoute module="SSO"><SystemLogsPage /></ProtectedRoute>} />
            <Route path="users" element={<ProtectedRoute module="USER"><UserList /></ProtectedRoute>} />
            <Route path="users/:id" element={<ProtectedRoute module="USER"><UserDetails /></ProtectedRoute>} />
            <Route path="roles" element={roleListPage} />
            <Route path="portal-access" element={<ProtectedRoute module="PORTAL_ACCESS"><PortalAccess /></ProtectedRoute>} />
            <Route path="sessions" element={<ProtectedRoute module="SESSION"><SessionList /></ProtectedRoute>} />
            <Route path="security/roles" element={rolePermissionsPage} />
            <Route path="roles/permissions" element={rolePermissionsPage} />
            <Route path="security/users" element={<Navigate to="/settings/security/roles" replace />} />
            <Route path="security/features" element={<FeatureList />} />
            <Route path="security/permissions" element={permissionListPage} />
            <Route path="features" element={<FeatureList />} />

            {/* Reports */}
            <Route path="reports" element={<FinancialReports />} />
            <Route path="reports/receivables" element={<ReceivablesReport />} />
            <Route path="reports/payables" element={<PayablesReport />} />
            <Route path="reports/tb" element={<TrialBalance />} />
            <Route path="reports/pl" element={<ProfitLoss />} />
            <Route path="reports/bs" element={<BalanceSheet />} />

            {/* Utility */}
            <Route path="settings" element={<CompanySettingsRedirect sub="general" />} />
            <Route path="settings/general" element={<GeneralSettings />} />
            <Route path="settings/security" element={<SecuritySettings />} />
            <Route path="settings/security/features" element={<FeatureList />} />
            <Route path="settings/security/permissions" element={permissionListPage} />
            <Route path="settings/notifications" element={<NotificationsSettings />} />
            <Route path="settings/security/roles" element={rolePermissionsPage} />
            <Route path="settings/security/users" element={<CompanySettingsRedirect sub="security/roles" />} />
            <Route path="settings/integrations" element={<IntegrationsSettings />} />
            <Route path="settings/audit-logs" element={auditSettingsPage} />
            <Route path="settings/preferences" element={<PreferencesSettings />} />
            <Route path="settings/appearance" element={<AppearanceSettings />} />
            <Route path="settings/guide" element={<UserManualGuidePage />} />
            <Route path="settings/themes" element={<CompanySettingsRedirect sub="appearance" />} />
            <Route path="settings/appearance-themes" element={<CompanySettingsRedirect sub="appearance" />} />
            <Route path="settings/plans" element={<SubscriptionPlansSettings />} />
            <Route path="settings/sales" element={<SalesSettings />} />
            <Route path="settings/account" element={<SalesSettings />} />
            <Route path="settings/inventory" element={<InventorySettingsPage />} />
            <Route path="settings/workflow" element={<WorkflowSettingsPage />} />
            <Route path="settings/crm" element={<CrmSettingsPage />} />
            <Route path="settings/organization" element={<OrganizationSettingsPage />} />
            <Route path="settings/organization/:section" element={<OrganizationSettingsPage />} />
            <Route path="settings/my-account" element={<CompanyProfileRedirect />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<CompanyNotFound />} />
          </Route>

          {/* 🏢 SUPER ADMIN ROUTES 🏢 */}
          <Route
            path="/super-admin"
            element={
              <ProtectedRoute requireCompany={false}>
                <RoleRoute allowedRoles={["super_admin"]}>
                  <CompanyLayout />
                </RoleRoute>
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/super-admin/dashboard" replace />} />
            <Route path="dashboard" element={<SuperAdminDashboard />} />

            {/* ── Organization Routes (Organization-first architecture) ── */}
            <Route path="organizations" element={<OrganizationList />} />
            <Route path="organizations/provision" element={<ProvisionOrganization />} />
            <Route path="workflow-templates" element={<PlatformWorkflowTemplatesPage />} />
            <Route path="workflow-templates/:templateId" element={<AutomationEditorPage templateMode={true} />} />
            <Route path="role-templates" element={<PlatformRoleTemplatesPage />} />
            <Route path="organizations/:organizationId" element={<OrganizationDetails />} />
            {/* Companies nested under organization (org-scoped view) */}
            <Route path="organizations/:organizationId/companies" element={<CompanyList />} />
            <Route path="organizations/:organizationId/companies/:id" element={<CompanyDetails />} />

            {/* ── Legacy Company Routes (preserved for backward compatibility) ── */}
            <Route path="companies" element={<CompanyList />} />
            <Route path="companies/:id" element={<CompanyDetails />} />
            <Route path="company-modules" element={<CompanyModuleManagement />} />
            <Route path="company-modules/:id" element={<CompanyModuleDetailsPage />} />

            {/* ── Users / Roles / Modules ── */}
            <Route path="users" element={<UserList />} />
            <Route path="users/:id" element={<UserDetails />} />
            <Route path="roles" element={<RoleList />} />
            <Route path="modules" element={<ModuleList />} />
            <Route path="modules/:id" element={<ModuleDetails />} />
            <Route path="module-routes" element={<ModuleRoutesList />} />
            <Route path="crm-integrations" element={<GlobalIntegrationProvidersPage />} />
            <Route path="crm-defaults" element={<GlobalCrmDefaultsPage />} />
            <Route path="user-manual" element={<PlatformUserManualPage />} />
            <Route path="integrations" element={<GlobalIntegrationProvidersPage />} />
            <Route path="integrations/providers" element={<GlobalIntegrationProvidersPage />} />

            <Route path="reports" element={<FinancialReports />} />
            <Route path="plans" element={<SubscriptionPlansSettings />} />
            <Route path="system-logs" element={<SystemLogsPage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
            <Route path="settings" element={<SuperAdminSettingsPage />} />
            <Route path="settings/*" element={<SuperAdminSettingsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* ── Catch-all 404 Route ── */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SidebarProvider>
    </Suspense>
  );
}

function CompanyNotFound() {
  const { companyId } = useParams();
  return <main className="p-8 space-y-4">
    <h1 className="text-xl font-semibold">404 · Page not found</h1>
    <p>This link does not match a page in your company.</p>
    <nav className="flex gap-5 underline">
      <Link to={workspacePath(companyId, 'dashboard')}>Company dashboard</Link>
      <Link to={workspacePath(companyId, 'accounts/dashboard')}>Accounts</Link>
      <Link to={workspacePath(companyId, 'inventory/dashboard')}>Inventory</Link>
    </nav>
  </main>;
}
