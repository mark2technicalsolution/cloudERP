import React from 'react';
import { ChevronDown } from 'lucide-react';
import SortableHeader from '../common/SortableHeader';
import DataTableRow from './DataTableRow';
import DataTableLoading from './DataTableLoading';
import DataTableEmptyState from './DataTableEmptyState';
import DataTableActionMenu from './DataTableActionMenu';
import { getSerialNumber } from '../../utils/serialNumberHelper';

/**
 * Core table body component:
 * - Desktop & Tablet (>= 640px): Full table with sortable headers, sticky action column, horizontal scroll
 * - Mobile (< 640px): Professional compact card-based view with 3-dot bottom sheet actions & selection
 */
export default function DataTableBody({
  columns = [],
  data = [],
  loading = false,
  skeletonRows = 8,
  emptyMessage = 'No records found',
  emptyDescription,
  onReset,
  sort,
  onSortChange,
  showIndex = true,
  pageIndexOffset = 0,
  rowActions = [],
  selectable = false,
  selectedRows = [],
  onSelectRow,
  onSelectAll,
  expandedRowId,
  onToggleExpand,
  renderExpandedRow,
  rowKey = 'id',
  onRowClick,
  rowClassName,
  tableClassName = '',
  permissionFeature
}) {
  const selectAllRef = React.useRef(null);
  const mobileSelectAllRef = React.useRef(null);
  const [localExpandedMobileIds, setLocalExpandedMobileIds] = React.useState(() => new Set());

  const toggleLocalMobileExpand = (key) => {
    setLocalExpandedMobileIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const getRowKey = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row, index);
    if (rowKey && row[rowKey] !== undefined) return row[rowKey];
    if (row.id !== undefined) return row.id;
    if (row._id !== undefined) return row._id;
    return index;
  };

  const currentPageKeys = React.useMemo(() => {
    return (data || []).map((row, idx) => getRowKey(row, idx));
  }, [data, rowKey]);

  const allSelected = React.useMemo(() => {
    if (!currentPageKeys.length) return false;
    return currentPageKeys.every((k) => selectedRows.includes(k));
  }, [currentPageKeys, selectedRows]);

  const someSelected = React.useMemo(() => {
    if (allSelected || !currentPageKeys.length) return false;
    return currentPageKeys.some((k) => selectedRows.includes(k));
  }, [allSelected, currentPageKeys, selectedRows]);

  React.useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
    if (mobileSelectAllRef.current) {
      mobileSelectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  const handleToggleSelectAll = (e) => {
    e.stopPropagation();
    if (onSelectAll) {
      onSelectAll(!allSelected && !someSelected, currentPageKeys);
    }
  };

  const hasRowActions = Boolean(
    typeof rowActions === 'function' ||
    (Array.isArray(rowActions) && rowActions.length > 0)
  );

  const totalColSpan = columns.length + (showIndex ? 1 : 0) + (hasRowActions ? 1 : 0) + (selectable ? 1 : 0);

  const handleSort = (field) => {
    if (!onSortChange) return;

    let nextDirection = 'asc';
    if (sort && sort.key === field) {
      if (sort.direction === 'asc') {
        nextDirection = 'desc';
      } else if (sort.direction === 'desc') {
        nextDirection = null; // reset to none
      }
    }

    onSortChange({
      key: nextDirection ? field : null,
      direction: nextDirection
    });
  };

  // Identify status column (if any) to highlight in mobile card headers
  const statusCol = React.useMemo(() => {
      return columns.find((c) => {
        const k = (c.key || c.id || '').toLowerCase();
        return k === 'status' || k === 'state' || k === 'paymentstatus' || k === 'isactive' || k === 'activestatus';
      });
    }, [columns]);

    // Identify primary name column (e.g. customerName, name, title)
    const nameCol = React.useMemo(() => {
      return columns.find((c) => {
        const k = (c.key || c.id || '').toLowerCase();
        return k.includes('name') || k === 'title';
      });
    }, [columns]);

    // Identify code/id column (e.g. customerCode, code, id, number)
    const codeCol = React.useMemo(() => {
      return columns.find((c) => {
        const k = (c.key || c.id || '').toLowerCase();
        return k.includes('code') || k.includes('number') || k === 'id';
      });
    }, [columns]);

    return (
      <div className={`flex-1 min-h-0 min-w-0 flex flex-col ${tableClassName}`}>
        {/* ── DESKTOP & TABLET TABLE (>= 640px, EXACT ORIGINAL PRESERVED) ── */}
        <div className="hidden sm:block flex-1 overflow-auto touch-scroll min-h-0 min-w-0 custom-scrollbar">
          <table className="w-full text-left text-sm whitespace-nowrap" aria-label="Data table">
            <thead className="bg-[var(--color-table-header)] dark:bg-[#161922] border-b border-[var(--color-border)] dark:border-[#2A2F3D] text-[var(--color-text-primary)] dark:text-[#A0A6B5] font-semibold sticky top-0 z-20">
              <tr>
                {/* Selection Checkbox Header */}
                {selectable && (
                  <th scope="col" className="px-4 py-3 w-10 text-center select-none">
                    <div className="flex items-center justify-center">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        checked={allSelected}
                        onChange={handleToggleSelectAll}
                        onClick={(e) => e.stopPropagation()}
                        className="w-4 h-4 rounded border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-[#4C8DFF] accent-zinc-900 dark:accent-[#4C8DFF] focus:ring-zinc-900/20 dark:focus:ring-[#4C8DFF]/20 focus:ring-offset-0 transition-colors cursor-pointer"
                        aria-label="Select all visible rows"
                      />
                    </div>
                  </th>
                )}

                {/* Index Header */}
                {showIndex && (
                  <th scope="col" className="px-4 py-3 w-12 text-center text-xs font-semibold text-zinc-600 dark:text-[#A0A6B5] uppercase tracking-wider select-none">
                    #
                  </th>
                )}

                {/* Dynamic Column Headers */}
                {columns.map((col) => {
                  const colKey = col.key || col.id;
                  const sortKey = col.sortKey || colKey;
                  const isSortable = Boolean(col.sortable && onSortChange);

                  const alignClass =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left';

                  if (isSortable) {
                    return (
                      <SortableHeader
                        key={colKey}
                        field={sortKey}
                        sortBy={sort?.key}
                        sortOrder={sort?.direction}
                        onSort={handleSort}
                        align={col.align}
                        width={col.width}
                        className={`p-4 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-[#A0A6B5] ${col.headerClassName || ''}`}
                        label={col.label || col.header || colKey}
                      />
                    );
                  }

                  return (
                    <th
                      scope="col"
                      key={colKey}
                      style={col.width ? { width: col.width, minWidth: col.width } : undefined}
                      className={`p-4 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-[#A0A6B5] select-none ${alignClass} ${col.headerClassName || ''}`}
                    >
                      {col.label || col.header || colKey}
                    </th>
                  );
                })}

                {/* Actions Header */}
                {hasRowActions && (
                  <th scope="col" className="p-4 text-right sticky right-0 bg-[var(--color-table-header)] dark:bg-[#161922] z-30 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)] text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)] dark:text-[#A0A6B5] select-none">
                    Actions
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]/60">
              {loading ? (
                <DataTableLoading columnCount={totalColSpan} rowCount={skeletonRows} />
              ) : !data || data.length === 0 ? (
                <DataTableEmptyState
                  colSpan={totalColSpan}
                  message={emptyMessage}
                  description={emptyDescription}
                  onReset={onReset}
                />
              ) : (
                data.map((row, index) => {
                  const key = typeof rowKey === 'function' ? rowKey(row, index) : row[rowKey] || index;
                  const isExpanded = expandedRowId !== undefined && expandedRowId !== null
                    ? expandedRowId === key || expandedRowId === row.id
                    : false;

                  return (
                    <DataTableRow
                      key={key}
                      row={row}
                      index={index}
                      rowIndex={getSerialNumber({ offset: pageIndexOffset, rowIndex: index })}
                      columns={columns}
                      rowActions={rowActions}
                      showIndex={showIndex}
                      selectable={selectable}
                      isSelected={selectedRows.includes(key)}
                      onSelectRow={(e) => onSelectRow && onSelectRow(key, row, e)}
                      isExpanded={isExpanded}
                      onToggleExpand={() => onToggleExpand && onToggleExpand(key, row)}
                      renderExpandedRow={renderExpandedRow}
                      onRowClick={onRowClick}
                      rowClassName={rowClassName}
                      permissionFeature={permissionFeature}
                    />
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── MOBILE CARD-BASED VIEW (< 640px screens) ── */}
        <div className="sm:hidden flex-1 overflow-y-visible md:overflow-y-auto p-3 space-y-2.5 min-h-0 bg-[var(--color-bg-base)] dark:bg-[#0F1117]/30">
          {/* Mobile Select All Header Strip */}
          {selectable && data && data.length > 0 && !loading && (
                <div className="flex items-center justify-between px-3 py-2 bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] rounded-xl text-xs shadow-2xs">
                  <label className="flex items-center gap-2 font-semibold text-zinc-700 dark:text-[#E6E8EE] cursor-pointer select-none">
                    <input
                      ref={mobileSelectAllRef}
                      type="checkbox"
                      checked={allSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-[#4C8DFF] accent-zinc-900 dark:accent-[#4C8DFF] cursor-pointer"
                    />
                    <span>Select All Visible ({data.length})</span>
                  </label>
                  {selectedRows.length > 0 && (
                    <span className="text-[11px] font-bold text-primary dark:text-[#4C8DFF]">
                      {selectedRows.length} selected
                    </span>
                  )}
                </div>
        )}

                {/* Mobile Loading Skeleton */}
                {loading ? (
                  Array.from({ length: Math.min(skeletonRows, 5) }).map((_, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] animate-pulse space-y-2.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/3" />
                        <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-16" />
                      </div>
                      <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded w-2/3" />
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1">
                          <div className="h-2.5 bg-zinc-100 dark:bg-zinc-800/60 rounded w-1/2" />
                          <div className="h-3.5 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
                        </div>
                        <div className="space-y-1">
                          <div className="h-2.5 bg-zinc-100 dark:bg-zinc-800/60 rounded w-1/2" />
                          <div className="h-3.5 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
                        </div>
                      </div>
                    </div>
                  ))
                ) : !data || data.length === 0 ? (
                  /* Mobile Empty State */
                  <div className="py-12 px-4 rounded-xl border border-zinc-200/80 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] text-center shadow-2xs">
                    <p className="font-bold text-sm text-zinc-800 dark:text-[#E6E8EE] mb-1">
                      {emptyMessage}
                    </p>
                    {emptyDescription && (
                      <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mb-4">
                        {emptyDescription}
                      </p>
                    )}
                    {onReset && (
                      <button
                        type="button"
                        onClick={onReset}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 dark:bg-[#1D212C] dark:hover:bg-[#222736] text-zinc-700 dark:text-[#E6E8EE] transition-colors"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                ) : (
                  /* Mobile Card List */
                  data.map((row, index) => {
                    const key = typeof rowKey === 'function' ? rowKey(row, index) : row[rowKey] || index;
                    const isControlledExpanded = expandedRowId !== undefined && expandedRowId !== null
                      ? expandedRowId === key || expandedRowId === row.id
                      : false;
                    const isExpanded = renderExpandedRow && onToggleExpand
                      ? isControlledExpanded
                      : localExpandedMobileIds.has(key);
                    const isSelected = selectedRows.includes(key);

                    // Determine Code / Identifier
                    const codeColRef = codeCol || columns[0];
                    const rawCodeVal = codeColRef ? row[codeColRef.key || codeColRef.id] : null;
                    const codeRendered = codeColRef?.render
                      ? codeColRef.render(rawCodeVal, row, index)
                      : (rawCodeVal !== undefined && rawCodeVal !== null && rawCodeVal !== '' ? String(rawCodeVal) : null);

                    // Determine Name / Primary Title
                    const nameColRef = nameCol || (columns.length > 1 ? columns[1] : columns[0]);
                    const rawNameVal = nameColRef ? row[nameColRef.key || nameColRef.id] : null;
                    const nameRendered = nameColRef?.render
                      ? nameColRef.render(rawNameVal, row, index)
                      : (rawNameVal !== undefined && rawNameVal !== null && rawNameVal !== '' ? String(rawNameVal) : null);

                    // Determine Status Badge
                    const statusVal = statusCol ? row[statusCol.key || statusCol.id] : null;
                    const statusRendered = statusCol?.render
                      ? statusCol.render(statusVal, row, index)
                      : (statusVal !== undefined && statusVal !== null && statusVal !== '' ? String(statusVal) : null);

                      // Filter remaining columns for body grid (exclude code, name, and status shown in header)
                      const bodyColumns = columns.filter((col) => {
                        if (col === codeColRef) return false;
                        if (col === nameColRef) return false;
                        if (col === statusCol) return false;
                        return true;
                      });

                      const rowTitle = typeof rawNameVal === 'string' ? rawNameVal : (typeof rawCodeVal === 'string' ? rawCodeVal : `Row #${index + 1}`);
                      // Split remaining columns: first 4 in compact 2x2 preview grid, rest inside expandable drawer
                      const primaryMobileCols = bodyColumns.slice(0, 4);
                      const extraMobileCols = bodyColumns.slice(4);
                      const hasMobileDetails = Boolean(renderExpandedRow || extraMobileCols.length > 0);

                      return (
                        <div
                          key={key}
                          onClick={onRowClick ? (e) => onRowClick(row, index, e) : undefined}
                          className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 p-3.5 rounded-xl border bg-white dark:bg-[#161922] shadow-2xs space-y-2.5 transition-colors ${onRowClick ? 'cursor-pointer active:scale-[0.99]' : ''
                            } ${isSelected
                              ? 'border-primary dark:border-[#4C8DFF] ring-2 ring-primary/20 dark:ring-[#4C8DFF]/20 bg-primary/[0.02] dark:bg-[#4C8DFF]/[0.03]'
                              : 'border-zinc-200/80 dark:border-[#2A2F3D] hover:border-zinc-300 dark:hover:border-[#3A4154]'
                            }`}
                         role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onRowClick ? (e) => onRowClick(row, index, e) : undefined(e); } }}>
                              {/* 1. Card Top Bar: Selection Checkbox, Index Badge, Code Badge, Status Badge & 3-Dot Action Menu */}
                              <div className="flex items-center justify-between gap-2 border-b border-zinc-100 dark:border-[#2A2F3D]/60 pb-2">
                                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                  {/* Checkbox with generous touch area */}
                                  {selectable && (
                                    <div
                                      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 p-1 -m-1 flex items-center justify-center shrink-0 cursor-pointer"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onSelectRow && onSelectRow(key, row, e);
                                      }}
                                     role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ((e) => {
                                        e.stopPropagation();
                                        onSelectRow && onSelectRow(key, row, e);
                                      })(e); } }}>
                                      <input
                                        type="checkbox"
                                        checked={Boolean(isSelected)}
                                        onChange={(e) => onSelectRow && onSelectRow(key, row, e)}
                                        className="w-4 h-4 rounded border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-[#4C8DFF] accent-zinc-900 dark:accent-[#4C8DFF] cursor-pointer"
                                        aria-label={`Select item #${index + 1}`}
                                      />
                                    </div>
                                  )}

                                  {/* Serial Number Badge */}
                                  {showIndex && (
                                    <span className="text-[10px] font-mono font-bold text-zinc-500 dark:text-[#A0A6B5] bg-zinc-100 dark:bg-[#1D212C] border border-zinc-200/70 dark:border-[#2A2F3D] px-1.5 py-0.5 rounded shrink-0">
                                      #{getSerialNumber({ offset: pageIndexOffset, rowIndex: index })}
                                    </span>
                                  )}

                                  {/* Code Badge */}
                                  {codeRendered && (
                                    <div className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-mono text-xs [&>*]:max-w-full [&>*]:truncate [&>*]:inline-block [&>*]:align-middle">
                                      {codeRendered}
                                    </div>
                                  )}

                                  {/* Status Badge */}
                                  {statusRendered && (
                                    <div className="shrink-0 ml-auto">
                                      {statusRendered}
                                    </div>
                                  )}
                                </div>

                                {/* 3-Dot Action Menu (Mobile Mode) */}
                                {hasRowActions && (
                                  <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                                    <DataTableActionMenu
                                      actions={rowActions}
                                      row={row}
                                      index={index}
                                      isMobile={true}
                                      mode="dropdown"
                                      rowTitle={rowTitle}
                                      permissionFeature={permissionFeature}
                                    />
                                  </div>
                                )}
                              </div>

                              {/* 2. Prominent Customer / Record Title */}
                              {nameRendered && (
                                <div className="pt-0.5">
                                  <h4 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight leading-snug">
                                    {nameRendered}
                                  </h4>
                                </div>
                              )}

                              {/* 3. Card Data Fields (Clean 2-Column Preview Grid) */}
                              {primaryMobileCols.length > 0 && (
                                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs pt-0.5">
                                    {primaryMobileCols.map((col) => {
                                      const colKey = col.key || col.id;
                                      const rawVal = row[colKey];
                                      const rendered = col.render
                                        ? col.render(rawVal, row, index)
                                        : (rawVal !== undefined && rawVal !== null && rawVal !== '' ? String(rawVal) : '-');

                                      return (
                                        <div key={colKey} className="space-y-0.5 min-w-0">
                                          <span className="text-[11px] uppercase font-bold text-zinc-400 dark:text-[#6B7184] tracking-wider block truncate">
                                            {col.label || col.header || colKey}
                                          </span>
                                            <div className="text-zinc-800 dark:text-[#E6E8EE] font-medium text-xs break-words">
                                              {rendered}
                                            </div>
                                          </div>
                                          );
                    })}
                                        </div>
                                      )
                                    }

                {/* 4. Expandable Details Drawer Toggle (Auto for extra columns or custom renderExpandedRow) */ }
                { hasMobileDetails && (
                                        <div className="pt-2 border-t border-zinc-100 dark:border-[#2A2F3D]/60 flex items-center justify-between">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (renderExpandedRow && onToggleExpand) {
                                                onToggleExpand(key, row);
                                              } else {
                                                toggleLocalMobileExpand(key);
                                              }
                                            }}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-[#4C8DFF] hover:underline cursor-pointer py-0.5"
                                          >
                                            <span>{isExpanded ? 'Hide Details' : 'View Full Details'}</span>
                                            <ChevronDown size={14} className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                                          </button>
                                        </div>
                                      )}

                                    {/* Expanded content slot */}
                                    {isExpanded && hasMobileDetails && (
                                      <div className="pt-2.5 border-t border-zinc-100 dark:border-[#2A2F3D]/60 text-xs space-y-2.5 animate-fade-in">
                                        {extraMobileCols.length > 0 && (
                                          <div className="rounded-xl border border-zinc-200/70 dark:border-[#2A2F3D] p-2.5 space-y-2 bg-zinc-50/40 dark:bg-[#10131A]/40">
                                            {extraMobileCols.map((col) => {
                                              const colKey = col.key || col.id;
                                              const rawVal = row[colKey];
                                              const rendered = col.render
                                                ? col.render(rawVal, row, index)
                                                : (rawVal !== undefined && rawVal !== null && rawVal !== '' ? String(rawVal) : '—');
                                              return (
                                                <div
                                                  key={colKey}
                                                  className="rounded-lg bg-white dark:bg-[#1D212C] border border-zinc-200/60 dark:border-[#2A2F3D] px-3 py-2.5 space-y-0.5"
                                                >
                                                  <span className="text-[10px] uppercase font-bold text-zinc-400 dark:text-[#6B7184] tracking-wider block">
                                                    {col.label || col.header || colKey}
                                                  </span>
                                                  <div className="text-zinc-800 dark:text-[#E6E8EE] font-semibold text-xs break-words">
                                                    {rendered}
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}
                                        {renderExpandedRow && renderExpandedRow(row)}
                                      </div>
                                    )}
                                  </div>
                                  );
          })
        )}
                                </div>
    </div>
                            );
}
