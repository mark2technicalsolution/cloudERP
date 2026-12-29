import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2, Globe, Users, ShieldCheck, CreditCard,
  ArrowRight, Clock, CheckCircle2,
  ChevronDown, Check, Calculator, Boxes, ShoppingCart,
  Briefcase, LogOut, ChevronRight
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectAuthContext, logout as logoutAction } from '../../auth/authSlice';
import { setSelectedCompany, selectSelectedCompany } from '../../company-management/companySlice';
import { useLogoutApiMutation } from '../../auth/services/authApi';
import { performSafeAutoCheckOut } from '../../../api/hr/hr.api';
import { removeCookie, clearLegacyAuthCookies } from '../../../utils/cookieHelper';
import MarkLogo from '../../../components/common/MarkLogo';
import SubscriptionNoticeBanner from '../../../components/common/SubscriptionNoticeBanner';
import { useAccessMode } from '../../../hooks/useAccessMode';
import { getEntitledModules } from '../../../utils/moduleNormalization';

/**
 * Common ERP Shell Workspace View.
 *
 * Rendered at /workspace when an authenticated member has 2+ authorized modules.
 * Derives all context directly and securely from SSO /api/sso/auth/me.
 */
export default function CommonWorkspaceView() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const authContext = useAppSelector(selectAuthContext);
  const selectedCompany = useAppSelector(selectSelectedCompany);

  const {
    organization,
    currentCompany,
    companies = [],
    membership,
    subscription,
    user,
  } = authContext;

  const activeCompanyId = selectedCompany?.id || currentCompany?.id || (companies.length > 0 ? companies[0].id : null);
  const activeCompanyCode = selectedCompany?.code || currentCompany?.code || (companies.length > 0 ? companies[0].code : '');
  const activeCompanyName = selectedCompany?.name || currentCompany?.name || (companies.length > 0 ? companies[0].name : 'Primary Company');

  const {
    isTrial,
    daysRemaining,
  } = useAccessMode();

  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [logoutApi] = useLogoutApiMutation();

  const entitledModules = useMemo(() => getEntitledModules(authContext), [authContext]);

  const isOwner =
    authContext?.membership?.memberType === 'OWNER' ||
    authContext?.user?.role === 'owner' ||
    authContext?.user?.membership?.memberType === 'OWNER' ||
    (Array.isArray(authContext?.user?.roles) &&
      authContext.user.roles.some((r) => (typeof r === 'string' ? r : r?.name)?.toUpperCase() === 'OWNER')) ||
    (Array.isArray(authContext?.roles) &&
      authContext.roles.some((r) => (typeof r === 'string' ? r : r?.name)?.toUpperCase() === 'OWNER'));

  const handleSelectCompany = (comp) => {
    dispatch(setSelectedCompany({
      id: comp.id,
      code: comp.code,
      name: comp.name || comp.legalName,
    }));
    setCompanyDropdownOpen(false);
  };

  const handleLogout = async () => {
    const activeCompanyId = currentCompany?.id || authContext?.currentCompany?.id || null;
    await performSafeAutoCheckOut(activeCompanyId);
    try {
      await logoutApi().unwrap();
    } catch {
      // Ignore API logout error and proceed with local cleanup
    } finally {
      removeCookie('ACCESS_TOKEN');
      removeCookie('ACCESS_TOKEN_REFRESH');
      clearLegacyAuthCookies();
      localStorage.clear();
      sessionStorage.clear();
      dispatch(logoutAction());
      navigate('/', { replace: true });
    }
  };

  const orgName = organization?.name || organization?.code || 'Organization';
  const orgCode = (organization?.code || '').toUpperCase();
  const userName = user?.fullName || user?.username || 'ERP User';
  const userEmail = user?.email || user?.username || '';

  const moduleCards = [
    {
      id: 'ACCOUNT',
      name: 'Finance & Accounts',
      code: 'accounts',
      description: 'General ledger, charts of accounts, journal vouchers, invoices, accounts receivable & payable, taxation & reports.',
      icon: Calculator,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200/80',
      buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      path: '/accounts/dashboard',
      isEntitled: entitledModules.includes('ACCOUNT'),
    },
    {
      id: 'INVENTORY',
      name: 'Inventory Management',
      code: 'inventory',
      description: 'Real-time stock tracking, warehouses, product batches, inventory adjustments & valuation reports.',
      icon: Boxes,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200/80',
      buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white',
      path: '/inventory/dashboard',
      isEntitled: entitledModules.includes('INVENTORY'),
    },
    {
      id: 'CRM',
      name: 'Sales & CRM',
      code: 'crm',
      description: 'Customer lifecycle, sales quotations, customer orders, lead tracking & sales analytics.',
      icon: ShoppingCart,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200/80',
      buttonBg: 'bg-zinc-900 hover:bg-zinc-800 text-white',
      path: '/crm/dashboard',
      isEntitled: entitledModules.includes('CRM'),
    },
    {
      id: 'PURCHASES',
      name: 'Purchasing & Procurement',
      code: 'purchase',
      description: 'Purchase requisitions, supplier requests for quotation (RFQs), purchase orders & supplier invoices.',
      icon: Briefcase,
      color: 'text-rose-600',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200/80',
      buttonBg: 'bg-rose-600 hover:bg-rose-700 text-white',
      path: '/purchase-requisitions',
      isEntitled: entitledModules.includes('PURCHASES') || entitledModules.includes('ACCOUNT'),
    },
  ];

  // Filter only entitled modules for the common workspace
  const activeLaunchers = moduleCards.filter((m) => m.isEntitled);

  return (
    <div className="min-h-screen bg-[#E8E9DF] dark:bg-[#0F1117] flex flex-col font-sans text-zinc-900 dark:text-[#E6E8EE] selection:bg-zinc-900 selection:text-white">
      {/* ── Top Bar / Global Header ── */}
      <header className="sticky top-0 z-30 bg-[#F7F7F0]/95 dark:bg-card-dark/95 border-b border-[#D5D8CA] dark:border-border-dark shadow-xs transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">

          {/* Brand Logo & Organization Context */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <MarkLogo className="h-8 w-auto object-contain cursor-pointer" onClick={() => navigate('/workspace')} />

            <div className="hidden sm:block h-6 w-px bg-zinc-200" />

            <div className="flex items-center gap-2">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-display font-bold text-zinc-900 tracking-tight capitalize">
                    {orgName}
                  </span>
                  {orgCode && (
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-600 border border-zinc-200">
                      {orgCode}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-semibold text-zinc-400">Enterprise Workspace</span>
              </div>

              {isOwner && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/90 shadow-2xs">
                  <ShieldCheck size={11} className="text-emerald-600" />
                  <span>Owner</span>
                </span>
              )}
            </div>
          </div>

          {/* Center / Right Actions */}
          <div className="flex items-center gap-3">

            {/* Active Company Switcher */}
            {companies.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCompanyDropdownOpen(!companyDropdownOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-border-dark bg-white dark:bg-surface-dark hover:bg-zinc-50 dark:hover:bg-hover-dark/40 text-zinc-700 dark:text-zinc-300 text-xs font-semibold shadow-2xs transition-colors"
                >
                  <Building2 size={14} className="text-zinc-500" />
                  <span className="max-w-[140px] truncate">{activeCompanyName}</span>
                  <ChevronDown size={13} className="text-zinc-400" />
                </button>

                {companyDropdownOpen && (
                  <>
                    <div aria-hidden="true" className="fixed inset-0 z-40" onClick={() => setCompanyDropdownOpen(false)} />
                    <div className="absolute right-0 top-full mt-1.5 w-64 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-xl py-2 z-50 animate-scale-up origin-top-right">
                      <div className="px-3 py-1.5 border-b border-[var(--color-border)] text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
                        Switch Company
                      </div>
                      <div className="max-h-60 overflow-y-auto py-1">
                        {companies.map((comp) => {
                          const isCurrent = comp.id === activeCompanyId || comp.code === activeCompanyCode;
                          return (
                            <button
                              key={comp.id || comp.code}
                              onClick={() => handleSelectCompany(comp)}
                              className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-[var(--color-surface-2)] transition-colors ${isCurrent ? 'font-bold text-zinc-900 bg-zinc-50/80' : 'text-zinc-600'
                                }`}
                            >
                              <div className="truncate mr-2">
                                <div className="truncate">{comp.name || comp.legalName}</div>
                                {comp.code && (
                                  <div className="text-[10px] font-mono text-zinc-400 uppercase">
                                    {comp.code}
                                  </div>
                                )}
                              </div>
                              {isCurrent && <Check size={14} className="text-emerald-600 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Organization Owner Link */}
            {isOwner && (
              <Link
                to="/owner/dashboard"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200/90 dark:border-border-dark hover:bg-zinc-50 dark:hover:bg-hover-dark/40 bg-white dark:bg-surface-dark text-xs font-semibold text-zinc-700 dark:text-zinc-300 shadow-2xs transition-colors"
              >
                <ShieldCheck size={13} className="text-emerald-600" />
                <span>Control Center</span>
              </Link>
            )}

            {/* User Profile & Logout Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-zinc-200/90 dark:border-border-dark hover:bg-zinc-50 dark:hover:bg-hover-dark/40 bg-white dark:bg-surface-dark transition-colors shadow-2xs group"
              >
                <div className="w-7 h-7 rounded-lg bg-zinc-900 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {userName.charAt(0).toUpperCase()}
                </div>
                <div className="hidden md:block text-left text-xs leading-tight">
                  <span className="font-bold text-zinc-800 block truncate max-w-[120px]">{userName}</span>
                  <span className="text-[10px] text-zinc-400 font-medium capitalize">
                    {membership?.memberType?.toLowerCase() || 'Member'}
                  </span>
                </div>
                <ChevronDown size={13} className="text-zinc-400 group-hover:text-zinc-600 transition-colors" />
              </button>

              {profileDropdownOpen && (
                <>
                  <div aria-hidden="true" className="fixed inset-0 z-40" onClick={() => setProfileDropdownOpen(false)} />
                  <div className="absolute right-0 top-full mt-1.5 w-72 bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] rounded-2xl shadow-xl py-2 z-50 animate-scale-up origin-top-right">
                    <div className="px-4 py-3 border-b border-zinc-100 dark:border-[#2A2F3D] bg-zinc-50 dark:bg-[#1D212C]/50 rounded-t-xl mb-1">
                      <p className="text-xs font-bold text-zinc-900 truncate">{userName}</p>
                      <p className="text-[11px] text-zinc-500 font-medium truncate">{userEmail}</p>
                      <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {membership?.memberType || 'Member'}
                      </div>
                    </div>

                    <div className="px-2 py-1 space-y-0.5">
                      {isOwner && (
                        <Link
                          to="/owner/dashboard"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 rounded-xl transition-colors"
                        >
                          <ShieldCheck size={14} className="text-emerald-600" />
                          <span>Organization Control Center</span>
                        </Link>
                      )}

                      <Link
                        to="/subscription"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 rounded-xl transition-colors"
                      >
                        <CreditCard size={14} className="text-zinc-500" />
                        <span>Subscription & Plan</span>
                      </Link>
                    </div>

                    <div className="border-t border-zinc-100 mt-1 pt-1 px-2">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors text-left"
                      >
                        <LogOut size={14} className="text-rose-500" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Global Subscription Notice Banner */}
      <SubscriptionNoticeBanner />

      {/* ── Main Workspace Body ── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Hero Section */}
        <section className="bg-zinc-900 dark:bg-[#161922] border border-zinc-800 dark:border-[#2A2F3D] rounded-2xl p-6 sm:p-8 text-white shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">

            <div className="space-y-2 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Enterprise ERP Shell
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-white">
                {orgName} Workspace
              </h1>
              <p className="text-xs sm:text-sm text-zinc-300 font-medium leading-relaxed">
                Welcome back, <span className="text-white font-semibold">{userName}</span>. You have access to {entitledModules.length} authorized business modules under <span className="text-white font-semibold">{activeCompanyName}</span>. Select an application below to continue.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isOwner && (
                <Link
                  to="/owner/dashboard"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-zinc-900 text-xs font-semibold hover:bg-zinc-100 transition-colors"
                >
                  <ShieldCheck size={14} className="text-emerald-600" />
                  <span>Organization Control Center</span>
                </Link>
              )}
              <Link
                to="/subscription"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold border border-zinc-700 transition-colors"
              >
                <CreditCard size={13} />
                <span>Subscription</span>
              </Link>
            </div>

          </div>
        </section>

        {/* ── Entitled Modules Launchpad ── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-display font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                Authorized Business Modules
              </h2>
              <p className="text-xs text-zinc-500 font-medium">
                Active applications provisioned for {activeCompanyName} under your subscription plan.
              </p>
            </div>
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 bg-white dark:bg-surface-dark px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-border-dark">
              {activeLaunchers.length} Active {activeLaunchers.length === 1 ? 'Module' : 'Modules'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeLaunchers.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.id}
                  className={`bg-white dark:bg-card-dark rounded-xl p-5 border dark:border-border-dark flex flex-col justify-between transition-colors duration-150 group ${mod.borderColor}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`w-10 h-10 rounded-lg ${mod.bgColor} ${mod.color} flex items-center justify-center`}>
                        <Icon size={20} />
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        <CheckCircle2 size={11} className="text-emerald-600" />
                        <span>Active</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-zinc-900 group-hover:text-primary transition-colors">
                        {mod.name}
                      </h3>
                      <p className="text-xs text-zinc-500 font-medium leading-relaxed mt-1 line-clamp-3">
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-5 mt-4 border-t border-zinc-100">
                    <Link
                      to={mod.path}
                      className={`w-full h-10 inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold transition-colors shadow-xs group-hover:shadow-md ${mod.buttonBg}`}
                    >
                      <span>Open {mod.name.split(' ')[0]}</span>
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

      </main>

      {/* ── Footer ── */}
        <footer className="border-t border-zinc-200/80 dark:border-border-dark bg-white dark:bg-card-dark py-6 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
            <p>© 2026 Nexmool. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span>Organization: <strong className="text-zinc-600 font-mono">{orgCode}</strong></span>
              <span>•</span>
              <Link to="/subscription" className="hover:text-zinc-600 transition-colors">Subscription</Link>
            </div>
          </div>
        </footer>
    </div>
  );
}
