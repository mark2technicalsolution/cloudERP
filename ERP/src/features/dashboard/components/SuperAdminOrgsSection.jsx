import React from "react";
import { Link } from "react-router-dom";
import { Building2, ChevronRight, ArrowRight, Search, XCircle, Plus, Briefcase } from "lucide-react";
import { TableSkeleton } from "../../../components/common/SkeletonLoader";
import DataTablePagination from "../../../components/data-table/DataTablePagination";
import { getSerialNumber } from "../../../utils/serialNumberHelper";

export default function SuperAdminOrgsSection({
  buildPath,
  orgSearch,
  setOrgSearch,
  orgFilter,
  setOrgFilter,
  totalOrgs,
  orgsLoading,
  organizations,
  filteredOrganizations,
  paginatedOrganizations,
  orgPage,
  setOrgPage,
  orgPageSize,
  setOrgPageSize,
}) {
  return (
          <div className="bg-white dark:bg-[#161922] rounded-none border border-zinc-200/90 dark:border-[#2A2F3D] overflow-hidden">
            {/* Header with Title and Search/Filters */}
            <div className="p-5 border-b border-zinc-100 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 flex items-center justify-center border border-blue-100 dark:border-blue-900/60">
                    <Building2 size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
                      Organization Overview
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-[#A0A6B5]">
                      Multi-tenant client organizations and their allocated workspaces
                    </p>
                  </div>
                </div>

                <Link
                  to={buildPath('/super-admin/organizations')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-[#E6E8EE] hover:text-zinc-700 dark:hover:text-[#4C8DFF] transition-colors group self-start sm:self-auto"
                >
                  View All ({totalOrgs ?? organizations.length})
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {/* Real-time search bar & filter tabs */}
              <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                <div className="relative w-full sm:flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-[#6B7184] pointer-events-none" />
                  <input
                    type="text"
                    value={orgSearch}
                    onChange={(e) => setOrgSearch(e.target.value)}
                    placeholder="Search organizations by name or code..."
                    className="w-full h-9 pl-9 pr-3 text-xs bg-zinc-50/70 hover:bg-zinc-50 focus:bg-white dark:bg-[#1D212C] dark:hover:bg-[#1D212C] dark:focus:bg-[#161922] dark:text-[#E6E8EE] rounded-lg border border-zinc-200 dark:border-[#2A2F3D] focus:border-zinc-400 dark:focus:border-[#4C8DFF] focus:ring-1 focus:ring-zinc-900/10 dark:focus:ring-[#4C8DFF]/20 outline-none transition-colors placeholder:text-zinc-400 dark:placeholder:text-[#6B7184]"
                  />
                  {orgSearch && (
                    <button
                      type="button"
                      onClick={() => setOrgSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 dark:text-[#6B7184] hover:text-zinc-700 dark:hover:text-[#E6E8EE] font-semibold px-1 rounded"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 w-full sm:w-auto p-0.5 bg-zinc-100 dark:bg-[#1D212C] rounded-lg text-xs font-medium self-stretch sm:self-auto">
                  {['ALL', 'ACTIVE', 'SUSPENDED'].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setOrgFilter(filter)}
                      className={`flex-1 sm:flex-initial px-3 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        orgFilter === filter
                          ? 'bg-white dark:bg-[#161922] text-zinc-900 dark:text-[#E6E8EE] shadow-2xs'
                          : 'text-zinc-500 dark:text-[#A0A6B5] hover:text-zinc-900 dark:hover:text-[#E6E8EE]'
                      }`}
                    >
                      {filter === 'ALL' ? 'All' : filter === 'ACTIVE' ? 'Active' : 'Suspended'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Organizations Table */}
            <div className="w-full min-w-0">
              {orgsLoading ? (
                <div className="p-6">
                  <TableSkeleton columns={6} rows={3} />
                </div>
              ) : organizations.length > 0 ? (
                filteredOrganizations.length > 0 ? (
                  <>
                  {/* Mobile Card View (< 640px) */}
                  <div className="sm:hidden divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                    {paginatedOrganizations.map((org, index) => {
                      const isSuspended = !org.active || org.status === 'SUSPENDED';
                      const initial = org?.name?.charAt(0)?.toUpperCase() || 'O';
                      const colorThemes = [
                        'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/60',
                        'bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/40',
                        'bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/40',
                        'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60',
                        'bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400 border-cyan-200 dark:border-cyan-900/60',
                      ];
                      const theme = colorThemes[index % colorThemes.length];
                      return (
                        <div key={org.id || index} className="p-4 space-y-2.5 hover:bg-zinc-50/70 dark:hover:bg-[#222736]/40 transition-colors">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={buildPath(`/super-admin/organizations/${org.id}`)}
                              className="flex items-center gap-2.5 min-w-0"
                            >
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border ${theme}`}>
                                {initial}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-sm text-zinc-900 dark:text-[#E6E8EE] truncate">
                                  {org.name}
                                </div>
                                <div className="mt-0.5">
                                  <span className="font-mono text-[10px] font-semibold text-zinc-600 dark:text-[#A0A6B5] bg-zinc-100/90 dark:bg-[#1D212C] px-1.5 py-0.5 rounded border border-zinc-200/80 dark:border-[#2A2F3D]">
                                    {org.code || '—'}
                                  </span>
                                </div>
                              </div>
                            </Link>
                            {isSuspended ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                Suspended
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60 shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Active
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-[#A0A6B5] pt-1">
                            <div className="flex items-center gap-3">
                              <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-[#E6E8EE]">
                                <Briefcase size={12} className="text-zinc-400 dark:text-[#6B7184]" />
                                {org.companyCount ?? 1} workspaces
                              </span>
                              <span>
                                {org.createdAt
                                  ? new Date(org.createdAt).toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </span>
                            </div>
                            <Link
                              to={buildPath(`/super-admin/organizations/${org.id}`)}
                              className="inline-flex items-center gap-0.5 text-xs font-semibold text-zinc-700 dark:text-[#4C8DFF] hover:underline shrink-0"
                            >
                              Manage <ChevronRight size={13} />
                            </Link>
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
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Organization</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Tenant Code</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Status</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Workspaces</th>
                        <th className="py-3 px-4 text-[10px] uppercase tracking-wider">Created</th>
                        <th className="py-3 px-4 text-right text-[10px] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                      {paginatedOrganizations.map((org, index) => {
                        const serialNumber = getSerialNumber({
                          page: orgPage,
                          pageSize: orgPageSize,
                          rowIndex: index,
                          pageBase: 0,
                        });
                        const isSuspended = !org.active || org.status === 'SUSPENDED';
                        const initial = org?.name?.charAt(0)?.toUpperCase() || 'O';
                        const colorThemes = [
                          'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/60',
                          'bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40',
                          'bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40',
                          'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60',
                          'bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400 border-cyan-200 dark:border-cyan-900/60',
                        ];
                        const theme = colorThemes[index % colorThemes.length];

                        return (
                          <tr key={org.id || index} className="hover:bg-zinc-50/70 dark:hover:bg-[#222736]/60 transition-colors">
                            <td className="py-3.5 px-4 text-center font-medium text-zinc-400 dark:text-[#6B7184]">
                              {serialNumber}
                            </td>

                            <td className="py-3.5 px-4">
                              <Link
                                to={buildPath(`/super-admin/organizations/${org.id}`)}
                                className="font-semibold text-zinc-900 dark:text-[#E6E8EE] hover:text-blue-600 dark:hover:text-[#4C8DFF] transition-colors flex items-center gap-2.5"
                              >
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border ${theme}`}>
                                  {initial}
                                </div>
                                <span className="truncate max-w-[170px] font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                                  {org.name}
                                </span>
                              </Link>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-mono text-[11px] font-semibold text-zinc-700 dark:text-[#E6E8EE] bg-zinc-100/90 dark:bg-[#1D212C] px-2 py-0.5 rounded-md border border-zinc-200/80 dark:border-[#2A2F3D]">
                                {org.code || '—'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              {isSuspended ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  Suspended
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  Active
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 font-semibold text-zinc-700 dark:text-[#E6E8EE]">
                              <span className="inline-flex items-center gap-1 text-xs">
                                <Briefcase size={12} className="text-zinc-400 dark:text-[#6B7184]" />
                                {org.companyCount ?? 1}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-zinc-500 dark:text-[#A0A6B5] text-xs">
                              {org.createdAt
                                ? new Date(org.createdAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <Link
                                to={buildPath(`/super-admin/organizations/${org.id}`)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 dark:text-[#A0A6B5] hover:text-blue-600 dark:hover:text-[#4C8DFF] px-2.5 py-1 rounded-md hover:bg-zinc-100 dark:hover:bg-[#222736] transition-colors"
                              >
                                Manage <ChevronRight size={13} />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                  </>
                ) : (
                  <div className="p-8 text-center bg-zinc-50/50 dark:bg-[#1D212C]/40">
                    <Building2 className="mx-auto text-zinc-300 dark:text-[#6B7184] mb-2" size={26} />
                    <p className="text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE]">No organizations match "{orgSearch}"</p>
                    <p className="text-[11px] text-zinc-400 dark:text-[#6B7184] mt-1">Try resetting your filters or search keywords.</p>
                  </div>
                )
              ) : (
                <div className="p-10 text-center flex flex-col items-center justify-center">
                  <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center mb-3 border border-blue-100 dark:border-blue-900/60">
                    <Building2 size={22} />
                  </div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] mb-1">No organizations provisioned yet</h4>
                  <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mb-4 max-w-sm">Create your first client tenant organization to get started.</p>
                  <Link
                    to={buildPath('/super-admin/organizations/provision')}
                    className="btn-primary text-xs inline-flex items-center gap-1.5 px-3.5 py-2"
                  >
                    <Plus size={14} /> Provision Organization
                  </Link>
                </div>
              )}
            </div>

            {/* Organizations Table Pagination */}
            {!orgsLoading && organizations.length > 0 && filteredOrganizations.length > 0 && (
              <DataTablePagination
                pagination={{
                  page: orgPage,
                  pageSize: orgPageSize,
                  total: filteredOrganizations.length,
                  totalPages: Math.ceil(filteredOrganizations.length / orgPageSize),
                }}
                onPageChange={(p) => setOrgPage(p)}
                onPageSizeChange={(s) => {
                  setOrgPageSize(s);
                  setOrgPage(0);
                }}
                pageSizeOptions={[5, 10, 20, 50]}
                itemName="organizations"
                pageIndexBase={0}
              />
            )}
          </div>
  );
}
