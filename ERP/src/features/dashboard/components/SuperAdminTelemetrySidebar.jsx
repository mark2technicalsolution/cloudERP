import React from "react";
import { Link } from "react-router-dom";
import {
  Activity, Server, Database, Radio, Cpu, Zap,
  Building2, Users, Layers, ShieldCheck, Globe, ChevronRight,
  Plus, Briefcase, Network,
} from "lucide-react";

export default function SuperAdminTelemetrySidebar({
  buildPath,
  liveStatsLoaded,
  liveStatsLoading,
  activeSessions,
  activeAssignments,
  totalOrgs,
  totalCompanies,
  handleLoadLiveStats,
}) {
  return (
        <div className="lg:col-span-4 space-y-0 min-w-0">

          {/* 1. Live System Health Card */}
          <div className="bg-white dark:bg-[#161922] rounded-none border border-zinc-200/90 dark:border-[#2A2F3D] p-3 space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-[#2A2F3D] pb-3.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-800/40">
                  <Activity size={15} />
                </div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                  System Telemetry
                </h3>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40 uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Operational
              </span>
            </div>

            {/* Health indicators */}
            <div className="space-y-2.5">
              {/* API Gateway */}
              <div className="border border-zinc-100 dark:border-[#2A2F3D] rounded-xl p-3 bg-zinc-50/50 dark:bg-[#1D212C] hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] text-zinc-600 dark:text-[#A0A6B5] flex items-center justify-center shadow-2xs">
                      <Server size={13} />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-600 dark:text-[#A0A6B5] uppercase tracking-wider">API Gateway</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Operational
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-[#A0A6B5] pl-8">All proxy routes active & responding</p>
              </div>

              {/* Database Cluster */}
              <div className="border border-zinc-100 dark:border-[#2A2F3D] rounded-xl p-3 bg-zinc-50/50 dark:bg-[#1D212C] hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] text-zinc-600 dark:text-[#A0A6B5] flex items-center justify-center shadow-2xs">
                      <Database size={13} />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-600 dark:text-[#A0A6B5] uppercase tracking-wider">Database Clusters</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Connected
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-[#A0A6B5] pl-8">Multi-tenant schemas mounted</p>
              </div>

              {/* Active Sessions */}
              <div className="border border-zinc-100 dark:border-[#2A2F3D] rounded-xl p-3 bg-zinc-50/50 dark:bg-[#1D212C] hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] text-zinc-600 dark:text-[#A0A6B5] flex items-center justify-center shadow-2xs">
                      <Radio size={13} />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-600 dark:text-[#A0A6B5] uppercase tracking-wider">Active Sessions</span>
                  </div>
                  {liveStatsLoaded ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {activeSessions} Live
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Standby
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between pl-8">
                  <p className="text-[11px] text-zinc-500 dark:text-[#A0A6B5]">
                    {liveStatsLoaded ? 'Real-time authenticated sessions' : 'Click to fetch active tokens'}
                  </p>
                  {!liveStatsLoaded && (
                    <button
                      type="button"
                      onClick={handleLoadLiveStats}
                      disabled={liveStatsLoading}
                      className="text-[10px] font-bold text-zinc-900 dark:text-[#4C8DFF] hover:text-zinc-700 dark:hover:text-[#6AA1FF] hover:underline"
                    >
                      {liveStatsLoading ? 'Checking...' : 'Check Now'}
                    </button>
                  )}
                </div>
              </div>

              {/* Module Integration Bus */}
              <div className="border border-zinc-100 dark:border-[#2A2F3D] rounded-xl p-3 bg-zinc-50/50 dark:bg-[#1D212C] hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] text-zinc-600 dark:text-[#A0A6B5] flex items-center justify-center shadow-2xs">
                      <Cpu size={13} />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-600 dark:text-[#A0A6B5] uppercase tracking-wider">Module Pipeline</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {activeAssignments} Connected
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-[#A0A6B5] pl-8">Runtime modules synchronizing</p>
              </div>
            </div>
          </div>

          {/* 2. Platform Quick Actions */}
          <div className="bg-white dark:bg-[#161922] rounded-none border border-zinc-200/90 dark:border-[#2A2F3D] p-3 space-y-3.5">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-[#2A2F3D] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center justify-center border border-amber-100 dark:border-amber-800/40">
                  <Zap size={15} />
                </div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                  Quick Actions
                </h3>
              </div>
            </div>

            <div className="space-y-1.5">
              {[
                {
                  label: 'Provision New Organization',
                  path: '/super-admin/organizations/provision',
                  icon: Plus,
                  color: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800/40',
                  badge: 'New',
                },
                {
                  label: 'All Organizations',
                  path: '/super-admin/organizations',
                  icon: Building2,
                  color: 'bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40',
                },
                {
                  label: 'Manage Companies & Workspaces',
                  path: '/super-admin/companies',
                  icon: Briefcase,
                  color: 'bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40',
                },
                {
                  label: 'Module Registry',
                  path: '/super-admin/modules',
                  icon: Layers,
                  color: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/40',
                },
                {
                  label: 'Module Route Mappings',
                  path: '/super-admin/module-routes',
                  icon: Network,
                  color: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/40',
                },
              ].map((act) => {
                const Icon = act.icon;
                return (
                  <Link
                    key={act.path}
                    to={buildPath(act.path)}
                    className="flex items-center justify-between h-12 px-3 rounded-xl border border-transparent hover:border-zinc-200/80 dark:hover:border-[#2A2F3D] hover:bg-zinc-50 dark:hover:bg-[#1D212C] transition-colors duration-150 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${act.color} group-hover:scale-105 transition-transform shadow-2xs`}>
                        <Icon size={15} />
                      </div>
                      <span className="text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                        {act.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {act.badge && (
                        <span className="text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/50 px-1.5 py-0.2 rounded-md uppercase">
                          {act.badge}
                        </span>
                      )}
                      <ChevronRight size={14} className="text-zinc-400 dark:text-[#6B7184] group-hover:text-zinc-700 dark:group-hover:text-[#E6E8EE] group-hover:translate-x-0.5 transition-colors" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 3. Platform Architecture Snapshot Card */}
          <div className="rounded-none border border-zinc-200/90 dark:border-[#2A2F3D] bg-zinc-50 dark:bg-[#161922] p-3 space-y-3">
            <div className="flex items-center gap-2 text-zinc-800 dark:text-[#E6E8EE]">
              <Globe size={15} className="text-blue-600 dark:text-[#4C8DFF]" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-[#E6E8EE]">Platform Deployment</h4>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-white dark:bg-[#1D212C] p-2.5 rounded-lg border border-zinc-200/60 dark:border-[#2A2F3D]">
                <span className="text-[10px] text-zinc-400 dark:text-[#6B7184] block font-semibold">TENANTS</span>
                <span className="font-bold text-zinc-800 dark:text-[#E6E8EE] text-sm">{totalOrgs} Multi-tenant</span>
              </div>
              <div className="bg-white dark:bg-[#1D212C] p-2.5 rounded-lg border border-zinc-200/60 dark:border-[#2A2F3D]">
                <span className="text-[10px] text-zinc-400 dark:text-[#6B7184] block font-semibold">WORKSPACES</span>
                <span className="font-bold text-zinc-800 dark:text-[#E6E8EE] text-sm">{totalCompanies} Active</span>
              </div>
            </div>
            <div className="pt-1 flex items-center justify-between text-[11px] text-zinc-500 dark:text-[#A0A6B5]">
              <span>Environment: Production Mode</span>
              <span className="font-mono text-zinc-400 dark:text-[#6B7184]">v2.4.0-cloud</span>
            </div>
          </div>

        </div>
  );
}
