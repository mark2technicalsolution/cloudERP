import React, { useState, useEffect } from 'react';
import {
  Shield,
  Sliders,
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../../features/notifications/notificationSlice';
import { confirmDialog } from '../../../utils/confirmDialog';
import {
  useGetAdminCrmDefaultsQuery,
  useUpdateAdminCrmDefaultsMutation,
  useSyncAdminCrmDefaultsToAllMutation,
} from '../../../api/sales-crm/crm.api';

export default function GlobalCrmDefaultsPage() {
  const dispatch = useAppDispatch();
  const { data: defaultsRes, isLoading, refetch } = useGetAdminCrmDefaultsQuery();
  const [updateDefaults, { isLoading: isSaving }] = useUpdateAdminCrmDefaultsMutation();
  const [syncAllCompanies, { isLoading: isSyncing }] = useSyncAdminCrmDefaultsToAllMutation();

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const [formData, setFormData] = useState({
    slaFirstResponseHours: 4,
    quotationValidityDays: 30,
    leadQualificationScoreThreshold: 50,
    baseCurrency: 'INR',
    autoAssignLeads: true,
    autoConvertOnApproval: true,
    enableDeduplication: true,
    businessHoursStart: '10:00',
    businessHoursEnd: '19:00',
    workingDays: 'MON,TUE,WED,THU,FRI,SAT',
    taxDisplayMode: 'EXCLUSIVE',
    maxSalesRepDiscountPct: 10,
    staleDealThresholdDays: 7,
    requireClosedLostReason: true,
    hotLeadScoreThreshold: 75,
    followUpCadenceDays: 3,
    duplicateLeadHandling: 'MERGE_BY_CONTACT',
    defaultLeadAssignmentMode: 'ROUND_ROBIN_POOL',
    autoCreateOpportunityOnConversion: true,
    autoScheduleStageFollowUpTasks: true,
    workingTimezone: 'Asia/Kolkata',
    notifyAssigneeOnLeadOrTask: true,
    activityReminderMinutesBefore: 30,
    defaultRoundRobinPool: {
      poolCode: 'DEFAULT_INBOUND_SALES_POOL',
      poolName: 'Default Inbound Sales Pool',
      routingStrategy: 'ROUND_ROBIN',
      isActive: true,
      isDefault: true,
      isSystemDefault: true,
    },
    starterTemplates: [],
  });

  useEffect(() => {
    const payload = defaultsRes?.data || (defaultsRes?.baseCurrency ? defaultsRes : null);
    if (payload) {
      setFormData({
        slaFirstResponseHours: payload.slaFirstResponseHours ?? 4,
        quotationValidityDays: payload.quotationValidityDays ?? 30,
        leadQualificationScoreThreshold: payload.leadQualificationScoreThreshold ?? 50,
        baseCurrency: payload.baseCurrency || 'INR',
        autoAssignLeads: payload.autoAssignLeads ?? true,
        autoConvertOnApproval: payload.autoConvertOnApproval ?? true,
        enableDeduplication: payload.enableDeduplication ?? true,
        businessHoursStart: (payload.businessHoursStart || '10:00').slice(0, 5),
        businessHoursEnd: (payload.businessHoursEnd || '19:00').slice(0, 5),
        workingDays: payload.workingDays || 'MON,TUE,WED,THU,FRI,SAT',
        taxDisplayMode: payload.taxDisplayMode || 'EXCLUSIVE',
        maxSalesRepDiscountPct: payload.maxSalesRepDiscountPct ?? 10,
        staleDealThresholdDays: payload.staleDealThresholdDays ?? 7,
        requireClosedLostReason: payload.requireClosedLostReason ?? true,
        hotLeadScoreThreshold: payload.hotLeadScoreThreshold ?? 75,
        followUpCadenceDays: payload.followUpCadenceDays ?? 3,
        duplicateLeadHandling: payload.duplicateLeadHandling || 'MERGE_BY_CONTACT',
        defaultLeadAssignmentMode: payload.defaultLeadAssignmentMode || 'ROUND_ROBIN_POOL',
        autoCreateOpportunityOnConversion: payload.autoCreateOpportunityOnConversion ?? true,
        autoScheduleStageFollowUpTasks: payload.autoScheduleStageFollowUpTasks ?? true,
        workingTimezone: payload.workingTimezone || 'Asia/Kolkata',
        notifyAssigneeOnLeadOrTask: payload.notifyAssigneeOnLeadOrTask ?? true,
        activityReminderMinutesBefore: payload.activityReminderMinutesBefore ?? 30,
        defaultRoundRobinPool: payload.defaultRoundRobinPool || {
          poolCode: 'DEFAULT_INBOUND_SALES_POOL',
          poolName: 'Default Inbound Sales Pool',
          routingStrategy: 'ROUND_ROBIN',
          isActive: true,
          isDefault: true,
          isSystemDefault: true,
        },
        starterTemplates: Array.isArray(payload.starterTemplates) ? payload.starterTemplates : [],
      });
    }
  }, [defaultsRes]);

  const toggleTemplate = (templateCode) => {
    setFormData((prev) => ({
      ...prev,
      starterTemplates: prev.starterTemplates.map((tpl) =>
        tpl.templateCode === templateCode ? { ...tpl, enabled: !tpl.enabled } : tpl
      ),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg(null);
      await updateDefaults({
        ...formData,
        businessHoursStart:
          formData.businessHoursStart.length === 5
            ? `${formData.businessHoursStart}:00`
            : formData.businessHoursStart,
        businessHoursEnd:
          formData.businessHoursEnd.length === 5
            ? `${formData.businessHoursEnd}:00`
            : formData.businessHoursEnd,
      }).unwrap();
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      refetch();
    } catch (err) {
      setErrorMsg(err?.data?.message || err.message || 'Failed to update global CRM defaults');
    }
  };

  const handleSyncAll = async () => {
    const confirmed = await confirmDialog({
      title: 'Sync Global CRM Defaults to All Companies',
      message:
        'This will apply the saved global operational defaults and enabled starter automation templates across all existing organizations without overwriting tenant-specific default owners or round-robin pools. Continue?',
    });
    if (!confirmed) return;

    try {
      setErrorMsg(null);
      const res = await syncAllCompanies().unwrap();
      const summary = res?.data || res;
      const count = summary?.syncedCompaniesCount ?? 0;
      const rulesCount = summary?.rulesSeededCount ?? 0;
      dispatch(
        addAlert({
          type: 'success',
          message: `Synced global CRM defaults to ${count} company/companies (${rulesCount} starter rule(s) seeded).`,
        })
      );
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Failed to sync defaults to all companies.';
      setErrorMsg(msg);
      dispatch(
        addAlert({
          type: 'error',
          message: msg,
        })
      );
    }
  };

  return (
    <div className="w-full flex-1 min-h-full bg-[var(--color-surface)] p-0 space-y-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-zinc-200 dark:border-[#2A2F3D]">
        <div>
          <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Shield size={17} className="text-primary" />
            Global CRM Onboarding Defaults & Starter Templates
          </h2>
          <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mt-0.5">
            Default settings and automation rules inherited automatically by newly provisioned organizations.
          </p>
        </div>

        <button
          type="button"
          disabled={isSyncing || isLoading}
          onClick={handleSyncAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40 bg-[var(--color-primary-light)]/70 dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-primary-light)] transition-colors disabled:opacity-50 shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? 'Syncing Companies...' : 'Sync to All Companies'}</span>
        </button>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>Global CRM defaults updated successfully! New organizations will inherit these settings.</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-xs text-zinc-500">Loading global CRM defaults...</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 items-stretch border-b border-zinc-200 dark:border-[#2A2F3D]">
            {/* Operational Defaults */}
            <div className="bg-[var(--color-surface)] p-4 rounded-none md:border-r border-b md:border-b-0 border-zinc-200 dark:border-[#2A2F3D] space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] flex items-center gap-1.5">
                <Sliders size={13} /> Default Operational Thresholds
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] mb-1">
                    First-Touch SLA (Hours)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="168"
                    value={formData.slaFirstResponseHours}
                    onChange={(e) =>
                      setFormData({ ...formData, slaFirstResponseHours: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1C202B] text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] mb-1">
                    Quotation Validity (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={formData.quotationValidityDays}
                    onChange={(e) =>
                      setFormData({ ...formData, quotationValidityDays: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1C202B] text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] mb-1">
                    Qualification Score Threshold
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.leadQualificationScoreThreshold}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        leadQualificationScoreThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1C202B] text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] mb-1">
                    Default Base Currency
                  </label>
                  <input
                    type="text"
                    maxLength={3}
                    value={formData.baseCurrency}
                    onChange={(e) =>
                      setFormData({ ...formData, baseCurrency: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1C202B] text-zinc-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-[#2A2F3D]">
                {[
                  { key: 'autoAssignLeads', label: 'Enable Auto-Assign Leads by default for new tenants' },
                  { key: 'autoConvertOnApproval', label: 'Auto-convert approved quotations to Sales Orders' },
                  { key: 'enableDeduplication', label: 'Enable Phone/Email Lead Deduplication by default' },
                ].map((opt) => (
                  <label key={opt.key} className="flex items-center gap-2 text-xs text-zinc-700 dark:text-[#A0A6B5] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData[opt.key])}
                      onChange={(e) => setFormData({ ...formData, [opt.key]: e.target.checked })}
                      className="rounded border-zinc-300 dark:border-[#2A2F3D] text-primary"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            {/* Business Hours & Working Days */}
            <div className="bg-[var(--color-surface)] p-4 rounded-none space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] flex items-center gap-1.5">
                <Clock size={13} /> Default Business Hours & Calendar
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] mb-1">
                    Business Hours Start
                  </label>
                  <input
                    type="time"
                    value={formData.businessHoursStart}
                    onChange={(e) =>
                      setFormData({ ...formData, businessHoursStart: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1C202B] text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] mb-1">
                    Business Hours End
                  </label>
                  <input
                    type="time"
                    value={formData.businessHoursEnd}
                    onChange={(e) =>
                      setFormData({ ...formData, businessHoursEnd: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1C202B] text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] mb-1">
                  Default Working Days
                </label>
                <input
                  type="text"
                  value={formData.workingDays}
                  onChange={(e) => setFormData({ ...formData, workingDays: e.target.value })}
                  placeholder="MON,TUE,WED,THU,FRI,SAT"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1C202B] text-zinc-900 dark:text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Default Round-Robin Sales Pool */}
          <div className="bg-[var(--color-surface)] p-4 rounded-none border-b border-zinc-200 dark:border-[#2A2F3D] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] flex items-center gap-1.5">
                <Users size={13} className="text-primary" /> Default Round-Robin Sales Pool
              </h3>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)]">
                  System Default
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  Active
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-zinc-50 dark:bg-[#1C202B] border border-zinc-200 dark:border-[#2A2F3D]">
              <div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white">
                  {formData.defaultRoundRobinPool?.poolName || 'Default Inbound Sales Pool'}
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-[#A0A6B5]">
                  Provisioned per organization with active sales/admin members (or tenant admin fallback).
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] text-zinc-700 dark:text-[#E6E8EE]">
                {formData.defaultRoundRobinPool?.routingStrategy || 'ROUND_ROBIN'}
              </span>
            </div>
          </div>

          {/* Starter Automation Templates */}
          <div className="bg-[var(--color-surface)] p-4 rounded-none border-b border-zinc-200 dark:border-[#2A2F3D] space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] flex items-center gap-1.5">
 Starter Lead-Routing Rules
              </h3>
              <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mt-1">
                Enabled lead-routing rules are provisioned idempotently per organization (follow-up tasks &amp; activities are managed in Workflow Automation Studio).
              </p>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-[#2A2F3D]">
              {formData.starterTemplates.map((tpl) => (
                <div key={tpl.templateCode} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-zinc-900 dark:text-[#E6E8EE]">
                        {tpl.name}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-[#1C202B] text-zinc-600 dark:text-[#A0A6B5]">
                        {tpl.triggerEvent} → {tpl.actionType}
                      </span>
                    </div>
                    {tpl.filterConditionsJson && (
                      <div className="text-[11px] font-mono text-zinc-600 dark:text-[#A0A6B5] bg-zinc-50 dark:bg-[#1C202B] px-2 py-0.5 rounded inline-block max-w-full break-all border border-zinc-200/70 dark:border-[#2A2F3D]">
                        {tpl.filterConditionsJson}
                      </div>
                    )}
                    <p className="text-xs text-zinc-500 dark:text-[#A0A6B5]">{tpl.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleTemplate(tpl.templateCode)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                      tpl.enabled
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-[#1C202B] dark:text-[#A0A6B5] border border-zinc-200 dark:border-[#2A2F3D]'
                    }`}
                  >
                    {tpl.enabled ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                    {tpl.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end px-4 py-3 bg-[var(--color-surface)]">
            <button
              type="submit"
              disabled={isSaving}
              className="btn-primary inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <Save size={13} />
              {isSaving ? 'Saving Global Defaults...' : 'Save Global CRM Defaults'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
