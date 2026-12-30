import React from "react";
import { Link } from "react-router-dom";
import { Layers, ChevronRight, Search, XCircle, ExternalLink, Trash2 } from "lucide-react";
import { TableSkeleton } from "../../../components/common/SkeletonLoader";
import DataTablePagination from "../../../components/data-table/DataTablePagination";
import { getSerialNumber } from "../../../utils/serialNumberHelper";
import { confirmDialog } from "../../../utils/confirmDialog";

export default function SuperAdminModulesSection({
  buildPath,
  moduleSearch,
  setModuleSearch,
  selectedModuleFilter,
  setSelectedModuleFilter,
  uniqueModuleNames,
  modulesLoading,
  companyModulesList,
  filteredCompanyModules,
  paginatedCompanyModules,
  modulePage,
  setModulePage,
  modulePageSize,
  setModulePageSize,
  isUpdatingStatus,
  updateModuleStatus,
  deleteCompanyModule,
  dispatch,
  addAlert,
}) {
  return (
          <div className="bg-white dark:bg-[#161922] rounded-none border border-zinc-200/90 dark:border-[#2A2F3D] overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-zinc-100 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-800/40">
                    <Layers size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                      Module Deployments & Route Bindings
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-[#A0A6B5]">
                      Assigned business modules across company workspaces
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="text-[11px] font-bold text-zinc-700 dark:text-[#A0A6B5] bg-zinc-100 dark:bg-[#1D212C] px-2.5 py-1 rounded-full border border-zinc-200 dark:border-[#2A2F3D]">
                    {companyModulesList.length} Total Allocations
                  </span>
                </div>
              </div>

              {/* Module search & quick filters */}
              <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                <div className="relative w-full sm:flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-[#6B7184] pointer-events-none" />
                  <input
                    type="text"
                    value={moduleSearch}
                    onChange={(e) => setModuleSearch(e.target.value)}
                    placeholder="Search company or module (e.g. ACCOUNT, INVENTORY)..."
                    className="w-full h-9 pl-9 pr-3 text-xs bg-zinc-50/70 dark:bg-[#1D212C] hover:bg-zinc-50 dark:hover:bg-[#222736] focus:bg-white dark:focus:bg-[#1D212C] text-zinc-900 dark:text-[#E6E8EE] rounded-lg border border-zinc-200 dark:border-[#2A2F3D] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-colors placeholder:text-zinc-400 dark:placeholder:text-[#6B7184]"
                  />
                  {moduleSearch && (
                    <button
                      type="button"
                      onClick={() => setModuleSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 hover:text-zinc-700 dark:hover:text-[#E6E8EE] font-semibold px-1 rounded"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {uniqueModuleNames.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setSelectedModuleFilter('ALL')}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                        selectedModuleFilter === 'ALL'
                          ? 'bg-zinc-900 text-white dark:bg-[#4C8DFF] dark:text-white shadow-2xs'
                          : 'bg-zinc-100 dark:bg-[#1D212C] text-zinc-600 dark:text-[#A0A6B5] hover:bg-zinc-200 dark:hover:bg-[#222736]'
                      }`}
                    >
                      All
                    </button>
                    {uniqueModuleNames.slice(0, 5).map((mName) => (
                      <button
                        key={mName}
                        type="button"
                        onClick={() => setSelectedModuleFilter(mName)}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase transition-colors whitespace-nowrap ${
                          selectedModuleFilter.toUpperCase() === mName.toUpperCase()
                            ? 'bg-zinc-900 text-white dark:bg-[#4C8DFF] dark:text-white shadow-2xs'
                            : 'bg-zinc-100 dark:bg-[#1D212C] text-zinc-600 dark:text-[#A0A6B5] hover:bg-zinc-200 dark:hover:bg-[#222736]'
                        }`}
                      >
                        {mName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Table */}
            <div className="w-full min-w-0">
              {modulesLoading ? (
                <div className="p-6">
                  <TableSkeleton columns={6} rows={4} />
                </div>
              ) : companyModulesList.length > 0 ? (
                filteredCompanyModules.length > 0 ? (
                  <>
                  {/* Mobile Card View (< 640px) */}
                  <div className="sm:hidden divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                    {paginatedCompanyModules.map((cm, idx) => {
                      const companyName = cm.company?.companyName || cm.companyName || 'Workspace';
                      const moduleName = cm.module?.name || cm.moduleName || 'Service';
                      const host = cm.module?.host;
                      const isActive = cm.active !== false && cm.status !== 'INACTIVE';
                      const getModuleBadge = (name) => {
                        const n = String(name).toUpperCase();
                        if (n.includes('ACCOUNT')) return 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/50';
                        if (n.includes('INVENTORY')) return 'bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/40';
                        if (n.includes('WORKFLOW')) return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50';
                        if (n.includes('CRM')) return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50';
                        if (n.includes('SSO')) return 'bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/40';
                        return 'bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] border-zinc-200 dark:border-[#2A2F3D]';
                      };
                      return (
                        <div key={cm.id || idx} className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to={buildPath('/super-admin/companies')}
                                className="font-semibold text-sm text-zinc-900 dark:text-[#E6E8EE] hover:text-blue-600 dark:hover:text-[#4C8DFF] inline-flex items-center gap-2 min-w-0"
                              >
                                <span className="w-6 h-6 rounded-md bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] flex items-center justify-center text-[10px] font-bold border border-zinc-200 dark:border-[#2A2F3D] shrink-0">
                                  {companyName.charAt(0).toUpperCase()}
                                </span>
                                <span className="truncate">{companyName}</span>
                              </Link>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${getModuleBadge(moduleName)}`}>
                                  {moduleName}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={isUpdatingStatus}
                              onClick={async () => {
                                try {
                                  await updateModuleStatus({ id: cm.id, active: !isActive }).unwrap();
                                  dispatch(addAlert({ type: 'success', message: 'Status updated successfully' }));
                                } catch (e) {
                                  dispatch(addAlert({ type: 'error', message: 'Failed to update status' }));
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${
                                isActive
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40'
                                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                              {isActive ? 'Active' : 'Suspended'}
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="min-w-0 truncate">
                              {host ? (
                                <a
                                  href={host}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-mono text-[11px] font-semibold text-blue-600 dark:text-[#4C8DFF] inline-flex items-center gap-1 truncate"
                                >
                                  <span className="truncate">{host}</span>
                                  <ExternalLink size={10} className="shrink-0" />
                                </a>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500 dark:text-[#A0A6B5]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                  Default Platform Gateway
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await confirmDialog({
                                  title: 'Remove Module Assignment?',
                                  message: `Remove ${moduleName} module from ${companyName}? This will disconnect runtime routes.`,
                                  confirmLabel: 'Remove Assignment',
                                  isDestructive: true,
                                });
                                if (ok) {
                                  try {
                                    await deleteCompanyModule(cm.id).unwrap();
                                    dispatch(addAlert({ type: 'success', message: 'Assignment unlinked successfully' }));
                                  } catch (e) {
                                    dispatch(addAlert({ type: 'error', message: 'Failed to remove assignment' }));
                                  }
                                }
                              }}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors shrink-0"
                              title="Unlink Module"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop & Tablet Table View (>= 640px) */}
                  <div className="hidden sm:block w-full max-w-full min-w-0 overflow-x-auto touch-scroll custom-scrollbar">
                  <table className="w-full min-w-[680px] text-left text-xs whitespace-nowrap">
                    <thead className="bg-zinc-50/80 dark:bg-[#1D212C] border-b border-zinc-100 dark:border-[#2A2F3D] text-zinc-500 dark:text-[#A0A6B5] font-semibold">
                      <tr>
                        <th className="py-3 px-4 w-12 text-center text-[10px] uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">#</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Target Company</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Module Service</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Service Gateway</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Runtime Status</th>
                        <th className="py-3 px-4 text-right text-[10px] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                      {paginatedCompanyModules.map((cm, idx) => {
                        const serialNumber = getSerialNumber({
                          page: modulePage,
                          pageSize: modulePageSize,
                          rowIndex: idx,
                          pageBase: 0,
                        });
                        const companyName = cm.company?.companyName || cm.companyName || 'Workspace';
                        const moduleName = cm.module?.name || cm.moduleName || 'Service';
                        const host = cm.module?.host;
                        const isActive = cm.active !== false && cm.status !== 'INACTIVE';

                        // Module color accent
                        const getModuleBadge = (name) => {
                          const n = String(name).toUpperCase();
                          if (n.includes('ACCOUNT')) return 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/50';
                          if (n.includes('INVENTORY')) return 'bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40';
                          if (n.includes('WORKFLOW')) return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50';
                          if (n.includes('CRM')) return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50';
                          if (n.includes('SSO')) return 'bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40';
                          return 'bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] border-zinc-200 dark:border-[#2A2F3D]';
                        };

                        return (
                          <tr key={cm.id || idx} className="hover:bg-zinc-50/70 dark:hover:bg-[#222736] transition-colors">
                            <td className="py-3.5 px-4 text-center font-medium text-zinc-400 dark:text-[#6B7184]">
                              {serialNumber}
                            </td>

                            <td className="py-3.5 px-4 font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                              <Link
                                to={buildPath('/super-admin/companies')}
                                className="hover:text-blue-600 dark:hover:text-[#4C8DFF] transition-colors inline-flex items-center gap-2"
                              >
                                <span className="w-6 h-6 rounded-md bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] flex items-center justify-center text-[10px] font-bold border border-zinc-200 dark:border-[#2A2F3D]">
                                  {companyName.charAt(0).toUpperCase()}
                                </span>
                                {companyName}
                              </Link>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider border ${getModuleBadge(moduleName)}`}>
                                {moduleName}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              {host ? (
                                <a
                                  href={host}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-mono text-[11px] font-semibold text-blue-600 dark:text-[#4C8DFF] bg-blue-50/80 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800/50 hover:bg-blue-100 dark:hover:bg-blue-950/70 transition-colors inline-flex items-center gap-1"
                                >
                                  {host}
                                  <ExternalLink size={10} />
                                </a>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-zinc-500 dark:text-[#A0A6B5] bg-zinc-50 dark:bg-[#1D212C] px-2 py-0.5 rounded border border-zinc-200/70 dark:border-[#2A2F3D]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Default Platform Gateway
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                disabled={isUpdatingStatus}
                                onClick={async () => {
                                  try {
                                    await updateModuleStatus({ id: cm.id, active: !isActive }).unwrap();
                                    dispatch(addAlert({ type: 'success', message: 'Status updated successfully' }));
                                  } catch (e) {
                                    dispatch(addAlert({ type: 'error', message: 'Failed to update status' }));
                                  }
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border cursor-pointer hover:shadow-2xs transition-colors ${
                                  isActive
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/60'
                                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40 hover:bg-rose-100 dark:hover:bg-rose-950/60'
                                }`}
                                title="Click to toggle module operational status"
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                {isActive ? 'Active' : 'Suspended'}
                              </button>
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await confirmDialog({
                                    title: 'Remove Module Assignment?',
                                    message: `Remove ${moduleName} module from ${companyName}? This will disconnect runtime routes.`,
                                    confirmLabel: 'Remove Assignment',
                                    isDestructive: true,
                                  });
                                  if (ok) {
                                    try {
                                      await deleteCompanyModule(cm.id).unwrap();
                                      dispatch(addAlert({ type: 'success', message: 'Assignment unlinked successfully' }));
                                    } catch (e) {
                                      dispatch(addAlert({ type: 'error', message: 'Failed to remove assignment' }));
                                    }
                                  }
                                }}
                                className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-zinc-400 dark:text-[#6B7184] hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                                title="Unlink Module"
                              >
                                <Trash2 size={15} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                  </>
                ) : (
                  <div className="p-8 text-center bg-zinc-50/50 dark:bg-[#161922]">
                    <Layers className="mx-auto text-zinc-300 dark:text-[#2A2F3D] mb-2" size={26} />
                    <p className="text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE]">No modules match search criteria</p>
                  </div>
                )
              ) : (
                <div className="p-8 text-center bg-zinc-50/40 dark:bg-[#161922]">
                  <Layers className="mx-auto text-zinc-300 dark:text-[#2A2F3D] mb-2" size={28} />
                  <p className="text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE]">No modules assigned yet</p>
                  <p className="text-[11px] text-zinc-400 dark:text-[#6B7184] mt-1">Navigate to Companies to assign runtime modules.</p>
                </div>
              )}
            </div>

            {/* Module Allocations Table Pagination */}
            {!modulesLoading && companyModulesList.length > 0 && filteredCompanyModules.length > 0 && (
              <DataTablePagination
                pagination={{
                  page: modulePage,
                  pageSize: modulePageSize,
                  total: filteredCompanyModules.length,
                  totalPages: Math.ceil(filteredCompanyModules.length / modulePageSize),
                }}
                onPageChange={(p) => setModulePage(p)}
                onPageSizeChange={(s) => {
                  setModulePageSize(s);
                  setModulePage(0);
                }}
                pageSizeOptions={[5, 10, 20, 50]}
                itemName="allocations"
                pageIndexBase={0}
              />
            )}
          </div>


  );
}
