import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useRoutePath } from "../../../hooks/useRoutePath";
import { selectCurrentUser, selectAuthContext, selectSessionStatus } from '../../../features/auth/authSlice';
import { useNavigate, Link } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';

import { dashboardApi } from '../../../api/account';
import { resolveRolePermissions } from '../../../config/rbacConfig';
import {
  User, Shield, Building2, Key, Activity, Users,
  LayoutGrid, PieChart, CheckCircle2, AlertCircle,
  RefreshCw, TrendingUp, TrendingDown, ChevronRight,
  Clock, Bell, Zap, BarChart3, Eye, ArrowUpRight,
  FileText, Wallet, CreditCard, Receipt, BookOpen,
  DollarSign, Landmark, Scale, ShieldCheck, Briefcase,
  CircleDollarSign, Navigation, Settings
} from 'lucide-react';

import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import ChartCard from '../../../components/reports/ChartCard';
import DashboardSection from '../../../components/common/DashboardSection';
import ActivityList from '../../../components/common/ActivityList';
import ApprovalList from '../../../components/common/ApprovalList';
import AlertList from '../../../components/common/AlertList';
import NavigationCard from '../../../components/common/NavigationCard';

// ──────────────────────────────────────────────────────────────────
// Icon mapping for dynamic widgets coming from the backend
// ──────────────────────────────────────────────────────────────────
const ICON_MAP = {
  'revenue': TrendingUp,
  'expense': Receipt,
  'invoice': FileText,
  'health': ShieldCheck,
  'approval': CheckCircle2,
  'collection': ArrowUpRight,
  'today': Clock,
  'customers': Users,
  'vendors': Briefcase,
  'sales': DollarSign,
  'purchase': CreditCard,
  'receivables': TrendingUp,
  'payables': TrendingDown,
  'cash': Wallet,
  'bank': Landmark,
  'budget': Scale,
  'gl': BookOpen,
  'ledger': BookOpen,
  'trial': Scale,
  'setting': Settings,
  'user': Users,
  'journal': FileText,
  'receipt': Receipt,
  'payment': CircleDollarSign,
  'gst': ShieldCheck,
  'tax': ShieldCheck,
  'audit': Eye,
  'log': FileText,
  'default': BarChart3
};

function getIconForWidget(widget) {
  if (!widget) return ICON_MAP.default;
  const id = (widget.id || widget.title || '').toLowerCase();
  for (const [key, Icon] of Object.entries(ICON_MAP)) {
    if (id.includes(key)) return Icon;
  }
  return ICON_MAP.default;
}

// ──────────────────────────────────────────────────────────────────
// Quick Action Helper
// ──────────────────────────────────────────────────────────────────
function getMappedPath(title, originalPath) {
  const t = title?.toLowerCase() || '';
  if (t.includes('sales invoice')) return 'accounts/sales/invoices/new';
  if (t.includes('purchase invoice')) return 'accounts/purchases/invoices/new';
  if (t.includes('journal')) return 'accounts/transactions/journal/new';
  if (t.includes('customer')) return 'accounts/masters/customers/new';
  if (t.includes('vendor')) return 'accounts/masters/vendors/new';
  if (t.includes('receipt')) return 'accounts/transactions/receipts/new';
  if (t.includes('payment')) return 'accounts/transactions/payments/new';
  if (t.includes('report')) return 'accounts/reports/ledger';

  if (originalPath && originalPath !== '#' && !originalPath.startsWith('/api')) {
    if (originalPath.startsWith('/')) {
      return `accounts${originalPath}`;
    }
    return `accounts/${originalPath}`;
  }
  return '#';
}

const CHART_DATA_KEYS = ['value'];
const EXPENSE_CHART_COLORS = ['#E11D48'];
const REVENUE_CHART_COLORS = ['#059669'];
const CASH_FLOW_COLORS = ['#0284C7'];
const RECEIVABLE_CHART_COLORS = ['#0D9488'];
const DEFAULT_CHART_COLORS = ['#059669', '#0284C7', '#D97706'];

function getCardMeta(card, rawVal) {
  const key = `${card?.id || ''} ${card?.title || ''}`.toLowerCase();
  const numVal = typeof rawVal === 'number' ? rawVal : Number(rawVal);

  // Determine group & currency formatting
  const isPrimary =
    key.includes('revenue') ||
    key.includes('expense') ||
    key.includes('receivable') ||
    key.includes('payable');

  const isLiquidity =
    key.includes('cash') ||
    key.includes('bank') ||
    key.includes('collection') ||
    key.includes('payment') ||
    key.includes('gst') ||
    key.includes('tax');

  const isCurrency =
    isPrimary ||
    isLiquidity;

  // Semantic variant
  let variant = 'default';
  if (key.includes('revenue') || key.includes('collection') || key.includes('health')) {
    variant = 'success';
  } else if (key.includes('expense') || key.includes('payable') || key.includes('payment')) {
    variant = !Number.isNaN(numVal) && numVal > 0 ? 'warning' : 'default';
  } else if (key.includes('gst') || key.includes('tax') || key.includes('approval')) {
    variant = !Number.isNaN(numVal) && numVal > 0 ? 'warning' : 'default';
  } else if (key.includes('receivable') || key.includes('cash') || key.includes('bank')) {
    variant = 'info';
  }

  return {
    group: isPrimary ? 'primary' : isLiquidity ? 'liquidity' : 'operations',
    isCurrency,
    variant,
  };
}

function formatCardValue(val, isCurrency) {
  if (val === null || val === undefined) return isCurrency ? '₹0' : '0';
  if (typeof val === 'number') {
    const formatted = val.toLocaleString('en-IN');
    return isCurrency ? `₹${formatted}` : formatted;
  }
  const str = String(val).trim();
  if (isCurrency && /^\d[\d,.]*$/.test(str)) {
    return `₹${str}`;
  }
  return str;
}

// ══════════════════════════════════════════════════════════════════
// MAIN DASHBOARD COMPONENT
// ══════════════════════════════════════════════════════════════════
function AccountDashboard() {
  const { buildPath } = useRoutePath();
  const currentUser = useAppSelector(selectCurrentUser);
  const authContext = useAppSelector(selectAuthContext);
  const loading = useAppSelector(selectSessionStatus) === 'checking';
  const selectedCompany = useAppSelector((s) => s.company.selectedCompany);
  const navigate = useNavigate();

  // ── RBAC Context ──
  const rbac = useMemo(() => {
    const role = currentUser?.role || 'viewer';
    return resolveRolePermissions(role);
  }, [currentUser?.role]);

  const accessibleModuleCount = useMemo(() => {
    const rawMods = authContext?.currentCompany?.modules || authContext?.modules;
    if (Array.isArray(rawMods)) {
      return rawMods.filter(
        (m) => m && m.active !== false && Array.isArray(m.features) && m.features.length > 0
      ).length;
    }
    return rbac.modules.length;
  }, [authContext, rbac.modules.length]);

  // ── Dashboard State ──
  const [cards, setCards] = useState([]);
  const [charts, setCharts] = useState([]);
  const [quickActions, setQuickActions] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [activities, setActivities] = useState([]);
  const [navigation, setNavigation] = useState([]);

  const [isLoadingCards, setIsLoadingCards] = useState(false);
  const [isLoadingQuickActions, setIsLoadingQuickActions] = useState(false);
  const [isLoadingApprovals, setIsLoadingApprovals] = useState(false);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);
  const [isLoadingActivities, setIsLoadingActivities] = useState(false);
  const [dashboardError, setDashboardError] = useState(null);
  const [chartRange, setChartRange] = useState('ALL');
  const [refreshKey, setRefreshKey] = useState(0);

  // ── Fetch Dashboard APIs ──
  const companyId = selectedCompany?.id;
  const hasUser = Boolean(currentUser);
  const canApprove = Boolean(rbac.permissions?.includes('APPROVE'));

  const fetchAll = useCallback(async () => {
    if (!hasUser || !companyId) return;

    const params = { companyId };

    setIsLoadingCards(true);
    setIsLoadingQuickActions(true);
    if (canApprove) setIsLoadingApprovals(true);
    setIsLoadingAlerts(true);
    setIsLoadingActivities(true);
    setDashboardError(null);

    try {
      const res = await dashboardApi.getDashboard(params);
      const data = res?.data || res || {};
      setCards(data.cards || []);
      setCharts(data.charts || []);
      setQuickActions(data.quickActions || []);
      setApprovals(canApprove ? (data.approvals || []) : []);
      setAlerts(data.alerts || []);
      setActivities(data.activities || []);
      setNavigation(data.navigation || []);
    } catch (err) {
      setDashboardError(err?.message || 'Unable to load dashboard data.');
      setCards([]);
      setCharts([]);
      setQuickActions([]);
      setApprovals([]);
      setAlerts([]);
      setActivities([]);
      setNavigation([]);
    } finally {
      setIsLoadingCards(false);
      setIsLoadingQuickActions(false);
      setIsLoadingApprovals(false);
      setIsLoadingAlerts(false);
      setIsLoadingActivities(false);
    }
  }, [companyId, hasUser, canApprove, refreshKey]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleRefresh = useCallback(() => setRefreshKey(prev => prev + 1), []);

  // ── Loading State ──
  if (!currentUser && loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] animate-fade-in">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin mb-3" />
        <p className="text-zinc-500 text-sm font-medium">Completing secure login...</p>
      </div>
    );
  }

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const roleLabel = (currentUser?.role || 'viewer').replace(/_/g, ' ');

  // ── Map API Data to Component Formats ──
  const mappedNavigation = useMemo(() => {
    return navigation.map(nav => ({
      id: nav.id,
      title: nav.title,
      path: buildPath(nav.data?.path || nav.api || '#'),
      icon: getIconForWidget(nav)
    }));
  }, [navigation, buildPath]);

  const groupedNavigation = useMemo(() => {
    const groups = {
      finance: { label: 'Finance & Accounting', items: [] },
      operations: { label: 'Sales & Purchases', items: [] },
      admin: { label: 'Administration & Audit', items: [] },
      other: { label: 'Other Modules', items: [] },
    };
    for (const item of mappedNavigation) {
      const t = (item.title || '').toLowerCase();
      if (t.includes('sales') || t.includes('purchase') || t.includes('customer') || t.includes('vendor')) {
        groups.operations.items.push(item);
      } else if (t.includes('setting') || t.includes('user') || t.includes('audit') || t.includes('role')) {
        groups.admin.items.push(item);
      } else if (t.includes('revenue') || t.includes('expense') || t.includes('journal') || t.includes('ledger') || t.includes('trial') || t.includes('account')) {
        groups.finance.items.push(item);
      } else {
        groups.other.items.push(item);
      }
    }
    return Object.values(groups).filter((g) => g.items.length > 0);
  }, [mappedNavigation]);

  const reportingDateLabel = useMemo(
    () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    []
  );

  const mappedActivities = useMemo(() => {
    return activities.map(act => ({
      id: act.id,
      title: act.title || act.data?.description || 'Activity',
      description: act.data?.user || act.module,
      timestamp: act.data?.createdAt,
      icon: Activity
    }));
  }, [activities]);

  const mappedAlerts = useMemo(() => {
    return alerts.map(alert => ({
      id: alert.id,
      title: alert.title,
      message: alert.data?.message,
      severity: alert.data?.severity || 'INFO'
    }));
  }, [alerts]);

  const mappedApprovals = useMemo(() => {
    return approvals.map(app => ({
      id: app.id,
      title: app.title || app.data?.reference || 'Pending Approval',
      module: app.module,
      status: app.data?.status || 'PENDING',
      amount: app.data?.amount
    }));
  }, [approvals]);

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg)]">
      {/* ────────── Page Header ────────── */}
      <PageHeader
        title="Account Dashboard"
        description={`${selectedCompany?.name || 'Company'} • ${roleLabel} overview`}
        icon={LayoutGrid}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-md tabular-nums">
            <Clock size={12} className="text-[var(--color-text-muted)]" />
            As of {reportingDateLabel}
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            className="btn-secondary flex items-center gap-1.5 text-xs h-8 px-3"
            disabled={isLoadingCards}
          >
            <RefreshCw size={13} className={isLoadingCards ? 'animate-spin' : ''} />
            Refresh
          </button>
          {isSuperAdmin && (
            <Link
              to={buildPath('/super-admin/dashboard')}
              className="btn-primary flex items-center gap-1.5 text-xs h-8 px-3"
            >
              <ShieldCheck size={13} />
              Admin Panel
            </Link>
          )}
        </div>
      </PageHeader>

      <div className="flex-1 overflow-auto p-0 bg-[var(--color-surface)]">
        <div className="w-full space-y-0">
        {dashboardError && (
          <div className="px-3 py-2.5 bg-red-50 dark:bg-red-950/30 border-b border-red-200 dark:border-red-900/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-300">
              <AlertCircle size={14} className="shrink-0" />
              <span>{dashboardError}</span>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="text-xs font-semibold text-red-700 dark:text-red-300 underline hover:no-underline shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
        {/* ────────── Dashboard Cards (KPIs) ────────── */}
        {companyId ? (
          <>
            <DashboardSection
              title="Key Metrics"
              icon={BarChart3}
              description="Real-time financial indicators."
            >
              {isLoadingCards ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-0 border-b border-[var(--color-border)]">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <StatCard key={i} loading={true} />
                  ))}
                </div>
              ) : cards.length > 0 ? (
                (() => {
                  const enriched = cards.map((card, idx) => {
                    const rawVal = card.data?.value ?? card.data ?? 0;
                    const trend = card.data?.trend;
                    const trendDir = trend?.direction === 'UP' ? 'up' : trend?.direction === 'DOWN' ? 'down' : 'neutral';
                    const meta = getCardMeta(card, rawVal);
                    const variant = trend
                      ? (trendDir === 'up' ? 'success' : trendDir === 'down' ? 'danger' : meta.variant)
                      : meta.variant;
                    return {
                      card,
                      idx,
                      meta,
                      variant,
                      trend,
                      trendDir,
                      formattedValue: formatCardValue(rawVal, meta.isCurrency),
                    };
                  });

                  const primaryCards = enriched.filter((c) => c.meta.group === 'primary');
                  const liquidityCards = enriched.filter((c) => c.meta.group === 'liquidity');
                  const operationCards = enriched.filter((c) => c.meta.group === 'operations');

                  const renderCompactStrip = (title, items, colsClass) => (
                    <div className="bg-[var(--color-surface)] border-b border-[var(--color-border)]">
                      <div className="px-3 py-1.5 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/40 flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                          {title}
                        </span>
                        <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                          {items.length} metrics
                        </span>
                      </div>
                      <div className={`grid ${colsClass} gap-0 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)]`}>
                        {items.map(({ card, idx, variant, formattedValue }) => {
                          const Icon = getIconForWidget(card);
                          const accentClass =
                            variant === 'success'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : variant === 'warning'
                                ? 'text-amber-600 dark:text-amber-400'
                                : variant === 'danger'
                                  ? 'text-red-600 dark:text-red-400'
                                  : variant === 'info'
                                    ? 'text-sky-600 dark:text-sky-400'
                                    : 'text-[var(--color-primary)]';

                          return (
                            <div
                              key={card.id || idx}
                              className="px-3 py-2.5 flex items-center gap-2.5 min-w-0 hover:bg-[var(--color-surface-2)]/40 transition-colors"
                            >
                              <div className={`w-7 h-7 rounded-md bg-[var(--color-surface-2)] border border-[var(--color-border)]/60 flex items-center justify-center shrink-0 ${accentClass}`}>
                                <Icon size={14} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] text-[var(--color-text-muted)] truncate leading-tight">
                                  {card.title}
                                </p>
                                <p className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums leading-tight mt-0.5 truncate">
                                  {formattedValue}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );

                  return (
                    <div className="space-y-0">
                      {primaryCards.length > 0 && (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-0">
                          {primaryCards.map(({ card, idx, variant, trend, trendDir, formattedValue }) => (
                            <StatCard
                              key={card.id || idx}
                              title={card.title}
                              value={<span className="tabular-nums">{formattedValue}</span>}
                              icon={getIconForWidget(card)}
                              trend={trend ? trendDir : null}
                              trendValue={trend ? `${trend.value}%` : null}
                              variant={variant}
                            />
                          ))}
                        </div>
                      )}

                      {liquidityCards.length > 0 &&
                        renderCompactStrip(
                          'Cash, Banking & Tax',
                          liquidityCards,
                          'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                        )}

                      {operationCards.length > 0 &&
                        renderCompactStrip(
                          'Operations & Controls',
                          operationCards,
                          'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
                        )}
                    </div>
                  );
                })()
              ) : (
                <div className="bg-[var(--color-surface)] rounded-none border border-[var(--color-border)] p-8 text-center flex flex-col items-center justify-center">
                  <BarChart3 className="mx-auto text-[var(--color-text-muted)] opacity-50 mb-2" size={32} />
                  <p className="text-sm text-[var(--color-text-secondary)] font-medium">No metric cards available for your role.</p>
                </div>
              )}
            </DashboardSection>

            {/* ────────── Charts Row ────────── */}
            {isLoadingCards || (loading && charts.length === 0) ? (
              <DashboardSection
                title="Analytics & Trends"
                icon={PieChart}
                description="Visualized financial insights."
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[var(--color-border)] border-b border-[var(--color-border)]">
                  <div className="h-[210px] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-none p-3 animate-pulse flex flex-col justify-between">
                    <div className="h-4 bg-[var(--color-surface-2)] rounded w-1/3" />
                    <div className="h-32 bg-[var(--color-surface-2)]/60 rounded-lg" />
                  </div>
                  <div className="h-[210px] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-none p-3 animate-pulse flex flex-col justify-between">
                    <div className="h-4 bg-[var(--color-surface-2)] rounded w-1/3" />
                    <div className="h-32 bg-[var(--color-surface-2)]/60 rounded-lg" />
                  </div>
                </div>
              </DashboardSection>
            ) : charts && charts.length > 0 ? (
              <DashboardSection
                title="Analytics & Trends"
                icon={PieChart}
                description="Visualized financial insights."
                action={
                  <div className="inline-flex items-center border border-[var(--color-border)] bg-[var(--color-surface)] rounded-md overflow-hidden" role="group" aria-label="Chart timeframe">
                    {[
                      { id: 'ALL', label: 'All' },
                      { id: '7D', label: '7D' },
                      { id: '30D', label: '30D' },
                      { id: '90D', label: '90D' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setChartRange(opt.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          chartRange === opt.id
                            ? 'bg-[var(--color-primary)] text-white'
                            : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                }
              >
                {(() => {
                  const filterChartData = (rows) => {
                    if (!Array.isArray(rows) || chartRange === 'ALL') return Array.isArray(rows) ? rows : [];
                    const days = chartRange === '7D' ? 7 : chartRange === '30D' ? 30 : 90;
                    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
                    const hasParseableDates = rows.some((r) => /^\d{4}-\d{2}-\d{2}/.test(String(r?.label || '')));
                    if (!hasParseableDates) return rows;
                    return rows.filter((r) => {
                      const ts = Date.parse(String(r?.label || ''));
                      return Number.isNaN(ts) || ts >= cutoff;
                    });
                  };

                  const getChartConfig = (chart) => {
                    const titleLower = (chart.title || chart.id || '').toLowerCase();
                    const chartType =
                      titleLower.includes('aging') || titleLower.includes('cash')
                        ? 'bar'
                        : 'area';
                    const chartColors = titleLower.includes('expense') || titleLower.includes('payable')
                      ? EXPENSE_CHART_COLORS
                      : titleLower.includes('revenue') || titleLower.includes('sales')
                        ? REVENUE_CHART_COLORS
                        : titleLower.includes('cash')
                          ? CASH_FLOW_COLORS
                          : titleLower.includes('receivable')
                            ? RECEIVABLE_CHART_COLORS
                            : DEFAULT_CHART_COLORS;
                    return { chartType, chartColors };
                  };

                  const trendCharts = charts.filter((c) => {
                    const t = (c.title || c.id || '').toLowerCase();
                    return !t.includes('aging') && !t.includes('cash');
                  });
                  const comparisonCharts = charts.filter((c) => {
                    const t = (c.title || c.id || '').toLowerCase();
                    return t.includes('aging') || t.includes('cash');
                  });

                  const renderChartItem = (chart, idx, compactEmpty = false) => {
                    const { chartType, chartColors } = getChartConfig(chart);
                    const filteredData = filterChartData(chart.data);
                    const hasData = filteredData.some((r) => Number(r?.value ?? 0) !== 0);
                    return (
                      <div key={chart.id || idx} className="min-w-0">
                        <ChartCard
                          title={chart.title}
                          type={chartType}
                          data={filteredData}
                          dataKeys={CHART_DATA_KEYS}
                          xAxisKey="label"
                          colors={chartColors}
                          height={compactEmpty && !hasData ? 128 : 176}
                        />
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-0">
                      {trendCharts.length > 0 && (
                        <div className={`grid grid-cols-1 ${trendCharts.length >= 2 ? 'lg:grid-cols-2' : ''} gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[var(--color-border)] border-b border-[var(--color-border)]`}>
                          {trendCharts.map((c, i) => renderChartItem(c, i, false))}
                        </div>
                      )}
                      {comparisonCharts.length > 0 && (
                        <div className={`grid grid-cols-1 ${comparisonCharts.length === 2 ? 'md:grid-cols-2' : comparisonCharts.length >= 3 ? 'md:grid-cols-2 xl:grid-cols-3' : ''} gap-0 divide-y md:divide-y-0 md:divide-x divide-[var(--color-border)] border-b border-[var(--color-border)]`}>
                          {comparisonCharts.map((c, i) => renderChartItem(c, i, true))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </DashboardSection>
            ) : null}

            {/* ────────── Approvals, Alerts, Activities Row ────────── */}
            {(() => {
              const showApprovals = rbac.permissions.includes('APPROVE');
              const showAlerts = !showApprovals || alerts.length > 0;
              const visibleCount = (showApprovals ? 1 : 0) + (showAlerts ? 1 : 0) + 1;
              const gridCols =
                visibleCount === 3
                  ? 'lg:grid-cols-3'
                  : visibleCount === 2
                    ? 'lg:grid-cols-2'
                    : 'lg:grid-cols-1';

              return (
                <div className={`grid grid-cols-1 ${gridCols} gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[var(--color-border)] border-b border-[var(--color-border)]`}>
                  {showApprovals && (
                    <DashboardSection
                      title={`Pending Approvals${mappedApprovals.length > 0 ? ` (${mappedApprovals.length})` : ''}`}
                      icon={CheckCircle2}
                      className="mb-0"
                      action={
                        <Link
                          to={buildPath('/accounts/transactions/journal')}
                          className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline inline-flex items-center gap-0.5"
                        >
                          Review <ChevronRight size={12} />
                        </Link>
                      }
                    >
                      <ApprovalList approvals={mappedApprovals} loading={isLoadingApprovals} />
                    </DashboardSection>
                  )}

                  {showAlerts && (
                    <DashboardSection
                      title={`Alerts${mappedAlerts.length > 0 ? ` (${mappedAlerts.length})` : ''}`}
                      icon={Bell}
                      className="mb-0"
                    >
                      <AlertList alerts={mappedAlerts} loading={isLoadingAlerts} />
                    </DashboardSection>
                  )}

                  <DashboardSection
                    title={`Recent Activity${mappedActivities.length > 0 ? ` (${mappedActivities.length})` : ''}`}
                    icon={Activity}
                    className="mb-0"
                  >
                    <ActivityList activities={mappedActivities} loading={isLoadingActivities} />
                  </DashboardSection>
                </div>
              );
            })()}

            {/* ────────── Module Navigation ────────── */}
            {groupedNavigation.length > 0 && (
              <DashboardSection
                title="Module Navigation"
                icon={Navigation}
                description="Quick access to key areas grouped by workflow."
              >
                <div className="divide-y divide-[var(--color-border)]">
                  {groupedNavigation.map((group) => (
                    <div key={group.label}>
                      <div className="px-3 py-1.5 bg-[var(--color-surface-2)]/40 border-b border-[var(--color-border)]">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                          {group.label}
                        </span>
                      </div>
                      <NavigationCard items={group.items} />
                    </div>
                  ))}
                </div>
              </DashboardSection>
            )}
          </>
        ) : (
          <div className="bg-[var(--color-surface)] rounded-none border border-[var(--color-border)] p-12 text-center">
            <Building2 className="mx-auto h-12 w-12 text-[var(--color-text-muted)] opacity-50 mb-4" />
            <h3 className="text-base font-bold text-[var(--color-text-primary)]">No company selected</h3>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">Please select a company to view its accounting dashboard.</p>
          </div>
        )}

        {/* Compact Account & Security Strip */}
        <div className="bg-[var(--color-surface)] rounded-none border border-[var(--color-border)] px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 flex items-center justify-center text-[var(--color-primary)] shrink-0">
              <User size={16} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                  {currentUser?.fullName || currentUser?.name || currentUser?.displayName || (currentUser?.firstName || currentUser?.lastName ? `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() : null) || currentUser?.username || 'Unknown'}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium capitalize bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                  {roleLabel}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Secure
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--color-text-muted)] mt-0.5">
                <span className="truncate">{currentUser?.email || 'N/A'}</span>
                <span>•</span>
                <span>{accessibleModuleCount} modules accessible</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              {rbac.permissions.slice(0, 3).map(p => (
                <span key={p} className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                  {p}
                </span>
              ))}
              {rbac.permissions.length > 3 && (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded bg-[var(--color-surface-2)] text-[var(--color-text-muted)] border border-[var(--color-border)]">
                  +{rbac.permissions.length - 3}
                </span>
              )}
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--color-border)] text-xs font-medium rounded-lg text-[var(--color-text-primary)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/30 transition-colors"
            >
              <Key size={13} className="text-[var(--color-primary)]" />
              Change Password
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

export default React.memo(AccountDashboard);
