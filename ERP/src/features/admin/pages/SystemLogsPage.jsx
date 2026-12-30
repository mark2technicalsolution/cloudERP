import React, { useMemo, useState } from 'react';
import { Download, Trash2, Search, X, RotateCcw, ScrollText, ChevronRight, ChevronDown, Copy, Check } from 'lucide-react';
import Pagination from '../../../components/common/Pagination';
import SortableHeader from '../../../components/common/SortableHeader';
import useApiFilters from '../../../hooks/useApiFilters';
import FILTER_CONFIGS from '../../../constants/filterConfigs';
import { createLogger } from '../../../utils/logger';
import { getSerialNumber } from '../../../utils/serialNumberHelper';

const logger = createLogger('SYSTEM_LOGS_PAGE');

/**
 * System Logs Page
 * Displays application logs from console and API interactions
 * Allows filtering, export, and log management
 */
export default function SystemLogsPage() {
  const { 
    filterBarProps, 
    paginationProps, 
    sortBy, 
    sortOrder, 
    filters, 
    page, 
    pageSize, 
    handleColumnSort 
  } = useApiFilters(FILTER_CONFIGS.systemLogs, { defaultPageSize: 10, defaultSortBy: 'timestamp-desc' });

  const searchQuery = filterBarProps.searchTerm || '';
  const filterLevel = filters.level || 'all';

  const [logs, setLogs] = useState([
    {
      id: 1,
      timestamp: new Date().toISOString(),
      level: 'info',
      context: 'APP',
      message: 'Application initialized successfully',
      data: null,
    },
    {
      id: 2,
      timestamp: new Date(Date.now() - 60000).toISOString(),
      level: 'debug',
      context: 'API_CLIENT',
      message: 'Token refresh completed',
      data: null,
    },
    {
      id: 3,
      timestamp: new Date(Date.now() - 120000).toISOString(),
      level: 'warn',
      context: 'PROTECTED_ROUTE',
      message: 'Company mismatch detected',
      data: { urlCompanyId: '123', selectedCompanyId: '456' },
    },
  ]);

  const [expandedLogIds, setExpandedLogIds] = useState(() => new Set());
  const [copiedLogId, setCopiedLogId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedLogIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopyData = async (id, data) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopiedLogId(id);
      setTimeout(() => setCopiedLogId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const levelCounts = useMemo(() => {
    const counts = { all: logs.length, info: 0, debug: 0, warn: 0, error: 0, fatal: 0 };
    for (const log of logs) {
      const key = log.level?.toLowerCase();
      if (key in counts) counts[key] += 1;
    }
    return counts;
  }, [logs]);

  const LEVEL_TABS = [
    { id: 'all', label: 'All' },
    { id: 'info', label: 'Info' },
    { id: 'debug', label: 'Debug' },
    { id: 'warn', label: 'Warn' },
    { id: 'error', label: 'Error' },
    { id: 'fatal', label: 'Fatal' },
  ];

  const getLevelBadge = (level) => {
    switch (level?.toLowerCase()) {
      case 'debug':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 inline-block uppercase tracking-wide">
            DEBUG
          </span>
        );
      case 'warn':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 inline-block uppercase tracking-wide">
            WARN
          </span>
        );
      case 'error':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 inline-block uppercase tracking-wide">
            ERROR
          </span>
        );
      case 'fatal':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 inline-block uppercase tracking-wide">
            FATAL
          </span>
        );
      case 'info':
      default:
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 inline-block uppercase tracking-wide">
            INFO
          </span>
        );
    }
  };

  const filteredLogs = logs.filter((log) => {
    const matchesLevel = filterLevel === 'all' || log.level === filterLevel;
    const matchesSearch =
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.context.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  const sortedLogs = [...filteredLogs].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];
    if (sortBy === 'timestamp') {
      valA = new Date(valA).getTime();
      valB = new Date(valB).getTime();
    }
    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const setPage = paginationProps.onPageChange;
  const displayedLogs = sortedLogs.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.max(1, Math.ceil(sortedLogs.length / pageSize));

  const handleExport = () => {
    const csv = [
      ['Timestamp', 'Level', 'Context', 'Message', 'Data'],
      ...filteredLogs.map((log) => [
        log.timestamp,
        log.level,
        log.context,
        log.message,
        JSON.stringify(log.data || ''),
      ]),
    ]
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-${new Date().toISOString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    logger.info('Logs exported', { count: filteredLogs.length });
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear all logs?')) {
      setLogs([]);
      logger.info('Logs cleared by user');
    }
  };

  return (
    <div className="w-full min-h-full flex flex-col bg-[var(--color-surface)]">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-[var(--color-text-primary)] tracking-tight">System Logs</h1>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
            View and manage application logs
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 h-8 px-3 bg-[var(--color-surface)] border border-[var(--color-border)] hover:bg-[var(--color-surface-2)] text-[var(--color-text-primary)] rounded-md text-xs font-medium transition-colors"
            title="Export logs as CSV"
          >
            <Download size={14} />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 h-8 px-3 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 rounded-md text-xs font-medium transition-colors"
            title="Clear all logs"
          >
            <Trash2 size={14} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* ── Filter / Search Bar ── */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/40">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 min-w-0 flex-1">
          {/* Search Input */}
          <div className="relative w-full sm:w-72 shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" size={14} />
            <input
              type="text"
              aria-label="Search logs"
              value={searchQuery}
              onChange={(e) => filterBarProps.onSearchChange(e.target.value)}
              placeholder="Search logs by message or context..."
              className="w-full h-8 pl-8 pr-7 bg-[var(--color-surface)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-md text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => filterBarProps.onSearchChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] p-0.5 rounded"
                title="Clear search"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Segmented Level Filter Tabs (Clean 3x2 grid on mobile, inline row on tablet+) */}
          <div className="grid grid-cols-3 sm:inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] w-full sm:w-auto max-w-full" role="tablist" aria-label="Filter by log level">
            {LEVEL_TABS.map((tab) => {
              const active = filterLevel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => filterBarProps.onFilterChange('level', tab.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 h-7 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--color-surface-2)] text-[var(--color-text-primary)] font-semibold'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-[11px] tabular-nums ${active ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-text-muted)]'}`}>
                    {levelCounts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Status & Reset */}
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 w-full sm:w-auto">
          {(searchQuery || filterLevel !== 'all') && (
            <button
              type="button"
              onClick={filterBarProps.onClearAll}
              className="h-8 px-2.5 border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] rounded-md text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              title="Reset filters"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
          <span className="text-xs text-[var(--color-text-muted)] tabular-nums px-1">
            {filteredLogs.length} {filteredLogs.length === 1 ? 'log' : 'logs'}
          </span>
        </div>
      </div>

      {/* ── Logs Table ── */}
      <div className="w-full min-w-0">
        {filteredLogs.length === 0 ? (
          <div className="border-b border-[var(--color-border)] bg-[var(--color-surface)] py-12 px-4 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-[var(--color-surface-2)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-2.5">
              <ScrollText size={18} className="stroke-[1.5]" />
            </div>
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">No system logs found</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-sm">
              No log entries match your current search query or filter criteria.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View (< 640px) */}
            <div className="sm:hidden divide-y divide-[var(--color-border)] bg-[var(--color-surface)]">
              {displayedLogs.map((log, index) => {
                const isExpanded = expandedLogIds.has(log.id);
                const hasData = Boolean(log.data);
                return (
                  <div key={log.id} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[10px] font-mono font-bold text-[var(--color-text-muted)] bg-[var(--color-surface-2)] border border-[var(--color-border)] px-1.5 py-0.5 rounded shrink-0">
                          #{getSerialNumber({ page, pageSize, rowIndex: index, pageBase: 0 })}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[var(--color-text-primary)] truncate">
                          {log.context}
                        </span>
                      </div>
                      <div className="shrink-0">{getLevelBadge(log.level)}</div>
                    </div>

                    <p className="text-xs text-[var(--color-text-primary)] leading-relaxed break-words">
                      {log.message}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--color-text-muted)]">
                      <span className="truncate">{new Date(log.timestamp).toLocaleString()}</span>
                      {hasData && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(log.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-[var(--color-primary)] hover:underline shrink-0 cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide Details' : 'View Payload'}</span>
                          <ChevronDown size={13} className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>
                      )}
                    </div>

                    {hasData && isExpanded && (
                      <pre className="p-2.5 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-secondary)] overflow-x-auto max-h-60 whitespace-pre-wrap break-all">
                        {JSON.stringify(log.data, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop & Tablet Table View (>= 640px) */}
            <div className="hidden sm:block erp-table-container w-full overflow-x-auto bg-[var(--color-surface)] border-x-0 rounded-none">
              <table className="w-full min-w-[946px] table-fixed divide-y divide-[var(--color-border)] text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--color-surface-2)] border-b border-[var(--color-border)] text-[11px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider select-none">
                    <th className="w-[56px] px-3 py-2 text-center">S.No.</th>
                    <SortableHeader field="timestamp" label="TIMESTAMP" sortBy={sortBy} sortOrder={sortOrder} onSort={handleColumnSort} className="w-[180px] px-3 py-2" />
                    <SortableHeader field="level" label="LEVEL" sortBy={sortBy} sortOrder={sortOrder} onSort={handleColumnSort} className="w-[90px] px-3 py-2 text-center" />
                    <SortableHeader field="context" label="CONTEXT" sortBy={sortBy} sortOrder={sortOrder} onSort={handleColumnSort} className="w-[160px] px-3 py-2" />
                    <th className="min-w-[220px] px-3 py-2 text-left">Message</th>
                    <th className="w-[240px] px-3 py-2 text-left">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {displayedLogs.map((log, index) => {
                    const isExpanded = expandedLogIds.has(log.id);
                    const hasData = Boolean(log.data);
                    return (
                      <React.Fragment key={log.id}>
                        <tr className="hover:bg-[var(--color-surface-2)]/60 transition-colors">
                          <td className="px-3 py-2 text-center font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
                            {getSerialNumber({ page, pageSize, rowIndex: index, pageBase: 0 })}
                          </td>
                          <td className="px-3 py-2 text-xs font-mono text-[var(--color-text-secondary)] truncate" title={new Date(log.timestamp).toLocaleString()}>
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {getLevelBadge(log.level)}
                          </td>
                          <td className="px-3 py-2 text-xs font-mono font-semibold text-[var(--color-text-primary)] truncate" title={log.context}>
                            {log.context}
                          </td>
                          <td className="px-3 py-2 text-xs text-[var(--color-text-primary)] font-medium truncate" title={log.message}>
                            <span className="truncate block max-w-full">
                              {log.message}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-xs font-mono">
                            {hasData ? (
                              <button
                                type="button"
                                onClick={() => toggleExpand(log.id)}
                                aria-expanded={isExpanded}
                                className="w-full inline-flex items-center gap-1.5 text-left text-[11px] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] bg-[var(--color-surface-2)] border border-[var(--color-border)] px-2 py-0.5 rounded transition-colors"
                                title={isExpanded ? 'Collapse payload' : 'Inspect payload'}
                              >
                                {isExpanded ? <ChevronDown size={12} className="shrink-0" /> : <ChevronRight size={12} className="shrink-0" />}
                                <span className="truncate flex-1">{JSON.stringify(log.data)}</span>
                              </button>
                            ) : (
                              <span className="text-[var(--color-text-muted)] font-mono text-xs">—</span>
                            )}
                          </td>
                        </tr>
                        {hasData && isExpanded && (
                          <tr className="bg-[var(--color-surface-2)]/50">
                            <td colSpan={6} className="px-4 py-2.5">
                              <div className="flex items-start justify-between gap-3">
                                <pre className="text-[11px] font-mono text-[var(--color-text-primary)] whitespace-pre-wrap break-all leading-relaxed m-0">
                                  {JSON.stringify(log.data, null, 2)}
                                </pre>
                                <button
                                  type="button"
                                  onClick={() => handleCopyData(log.id, log.data)}
                                  className="inline-flex items-center gap-1 h-7 px-2 shrink-0 bg-[var(--color-surface)] border border-[var(--color-border)] hover:bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] rounded text-[11px] font-medium transition-colors"
                                  title="Copy JSON payload"
                                >
                                  {copiedLogId === log.id ? <Check size={12} /> : <Copy size={12} />}
                                  <span>{copiedLogId === log.id ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="px-4 py-2.5 border-y border-[var(--color-border)] bg-[var(--color-surface)]">
              <Pagination
                {...paginationProps}
                page={page}
                onPageChange={setPage}
                totalPages={totalPages}
                totalElements={filteredLogs.length}
                itemName="logs"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
