import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Download,
  Settings2,
  Check,
  X
} from 'lucide-react';
import DataTableFilters from './DataTableFilters';
import DataTableSearch from './DataTableSearch';
import ColumnVisibilityToggle from '../common/ColumnVisibilityToggle';
import CustomSelect from '../common/CustomSelect';
import { usePermission } from '../../hooks/usePermission';
import { useAuth } from '../../hooks/useAuth';
import { hasPermission } from '../../utils/moduleNormalization';

/**
 * Top toolbar for DataTable including search, quick filters, advanced filter toggle,
 * column visibility, export, reset, and refresh.
 *
 * Provides responsive dual layouts:
 * - Desktop (>= 640px): Standard enterprise horizontal toolbar (preserved 100%)
 * - Mobile (< 640px): Full-width search, compact action row, collapsible filter panel with
 *   2-column min/max layout, and unified Tools bottom sheet
 */
export default function DataTableHeader({
  searchable = false,
  searchValue = '',
  searchPlaceholder = 'Search...',
  onSearchChange,
  searchAction,
  searchDebounceMs = 400,
  createOption,
  data = [],
  filters = [],
  filterValues = {},
  onFilterChange,
  onReset,
  hasAdvancedFilters = false,
  isAdvancedOpen = false,
  onToggleAdvanced,
  activeAdvancedCount = 0,
  onRefresh,
  isRefreshing = false,
  columns = [],
  visibleColumns,
  onVisibleColumnsChange,
  onExport,
  exportLabel = 'Export',
  headerActions,
  leftHeaderActions,
  selectable = false,
  selectedCount = 0,
  onClearSelection,
  bulkActions = [],
  selectedRows = [],
  permissionFeature,
  feature,
  module
}) {
  const { user } = useAuth();
  const tableFeature = permissionFeature || feature || module;
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileColumnsOpen, setMobileColumnsOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Close tools on Escape
  useEffect(() => {
    if (!mobileToolsOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileToolsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileToolsOpen]);

  const createPermFeature =
    createOption?.permission?.feature ||
    createOption?.permission?.module ||
    (typeof createOption?.permission === 'string' && createOption.permission.includes(':')
      ? createOption.permission.split(':')[0]
      : createOption?.permission || tableFeature);

  const createPermAction =
    createOption?.permission?.action ||
    (typeof createOption?.permission === 'string' && createOption.permission.includes(':')
      ? createOption.permission.split(':')[1]
      : 'CREATE');

  const canCreate = usePermission(createPermFeature, createPermAction);
  const effectiveCreateOption = (!createOption || (createPermFeature && !canCreate)) ? null : createOption;
  const effectiveSearchAction = (!searchAction || (tableFeature && !canCreate)) ? null : searchAction;

  const permittedBulkActions = React.useMemo(() => {
    if (!Array.isArray(bulkActions)) return [];
    return bulkActions.filter((action) => {
      if (!action) return false;
      if (action.permission) {
        return hasPermission(user?.permissions, action.permission, action.action);
      }
      const actionKey = String(action.key || action.id || action.action || '').toUpperCase();
      const actionLabel = String(action.label || '').toUpperCase();
      if (actionKey.includes('DELETE') || actionLabel.includes('DELETE') || action.action === 'DELETE') {
        const feat = action.feature || action.module || tableFeature;
        if (feat) {
          return hasPermission(user?.permissions, feat, 'DELETE');
        }
      }
      return true;
    });
  }, [bulkActions, user?.permissions, tableFeature]);

  const safeVisibleColumns = Array.isArray(visibleColumns) ? visibleColumns : columns.map(c => c.key || c.id);

  const toggleColumnVisibility = (colId) => {
    if (!onVisibleColumnsChange) return;
    const next = safeVisibleColumns.includes(colId)
      ? safeVisibleColumns.filter(id => id !== colId)
      : [...safeVisibleColumns, colId];
    onVisibleColumnsChange(next);
  };

  // Compute active filters count (basic filters + advanced filters)
  const activeFilterCount = React.useMemo(() => {
    let count = 0;
    if (filters && Array.isArray(filters) && filterValues && typeof filterValues === 'object') {
      filters.forEach((filter) => {
        const key = filter.key || filter.id;
        const val = filterValues[key];
        if (val !== undefined && val !== null && String(val).trim() !== '' && String(val) !== 'all') {
          count++;
        }
      });
    }
    count += (activeAdvancedCount || 0);
    return count;
  }, [filters, filterValues, activeAdvancedCount]);

  // Group basic filters into standalone fields and paired Min/Max fields for mobile
  const { standaloneFilters, pairedMinMaxFilters } = React.useMemo(() => {
    if (!Array.isArray(filters) || filters.length === 0) {
      return { standaloneFilters: [], pairedMinMaxFilters: [] };
    }

    const minFilters = [];
    const maxFilters = [];
    const others = [];

    filters.forEach((f) => {
      const key = (f.key || f.id || '').toLowerCase();
      if (key.startsWith('min')) {
        minFilters.push(f);
      } else if (key.startsWith('max')) {
        maxFilters.push(f);
      } else {
        others.push(f);
      }
    });

    const pairs = [];
    const unpairedMin = [];

    minFilters.forEach((minF) => {
      const minKey = (minF.key || minF.id || '').toLowerCase().replace('min', '');
      const matchIndex = maxFilters.findIndex(
        (maxF) => (maxF.key || maxF.id || '').toLowerCase().replace('max', '') === minKey
      );
      if (matchIndex !== -1) {
        pairs.push({ min: minF, max: maxFilters[matchIndex] });
        maxFilters.splice(matchIndex, 1);
      } else {
        unpairedMin.push(minF);
      }
    });

    return {
      standaloneFilters: [...others, ...unpairedMin, ...maxFilters],
      pairedMinMaxFilters: pairs
    };
  }, [filters]);

  return (
      <div className="p-3 sm:p-4 border-b border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#161922] space-y-2.5">
        {/* ── DESKTOP & TABLET TOOLBAR (>= sm, EXACT ORIGINAL PRESERVED) ── */}
        <div className="hidden sm:flex flex-wrap xl:flex-nowrap items-end justify-between gap-3">
          {/* Left Side: Search + Quick Basic Filters */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              (searchable ? 1 : 0) + (Array.isArray(filters) ? filters.length : 0) >= 5
                ? 'lg:grid-cols-5'
                : 'md:grid-cols-4'
            } gap-2.5 flex-1 min-w-0 items-end`}
          >
            {searchable && (
              <DataTableSearch
                value={searchValue}
                onChange={onSearchChange}
                placeholder={searchPlaceholder}
                debounceMs={searchDebounceMs}
                createOption={effectiveCreateOption}
                searchAction={effectiveSearchAction}
                data={data}
              />
            )}

            <DataTableFilters
              filters={filters}
              filterValues={filterValues}
              onFilterChange={onFilterChange}
            />
          </div>

          {/* Right Side: Toolbar Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap w-full sm:w-auto justify-start sm:justify-end shrink-0 pt-2 sm:pt-0">
            {/* Selected Count Indicator */}
            {selectable && selectedCount > 0 && (
              <div className="flex items-center gap-1.5 px-2.5 h-9 bg-[var(--color-primary)] text-white dark:bg-[#4C8DFF] dark:text-white rounded-lg text-[11px] font-medium shadow-2xs">
                <span className="font-semibold">{selectedCount}</span>
                <span>selected</span>
                {onClearSelection && (
                  <button
                    type="button"
                    onClick={onClearSelection}
                    className="p-0.5 text-zinc-400 hover:text-white rounded transition-colors ml-0.5 cursor-pointer"
                    title="Clear selection"
                    aria-label="Clear selection"
                  >
                    <X size={12} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            )}

            {/* Bulk Actions */}
            {selectable && selectedCount > 0 && permittedBulkActions && permittedBulkActions.length > 0 && (
              <div className="flex items-center gap-1.5">
                {permittedBulkActions.map((action) => (
                  <button
                    key={action.key || action.id || action.label}
                    type="button"
                    onClick={() => action.onClick && action.onClick(selectedRows)}
                    disabled={action.disabled}
                    className={`h-9 px-3 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer ${action.className || 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:bg-[#1D212C] dark:border-[#2A2F3D] dark:text-[#E6E8EE] dark:hover:bg-[#222736]'
                      }`}
                    title={action.tooltip || action.label}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Export Button */}
            {onExport && (
              <button
                type="button"
                onClick={onExport}
                className="h-9 px-3 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] bg-[var(--color-surface)] dark:bg-[#1D212C] border border-[var(--color-border)] dark:border-[#2A2F3D] rounded-lg hover:bg-[var(--color-surface-2)] dark:text-[#E6E8EE] dark:hover:text-white dark:hover:bg-[#222736] transition-colors flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer"
                title={exportLabel}
              >
                <Download size={14} />
                <span>
                  {selectedCount > 0 ? `Export (${selectedCount})` : exportLabel}
                </span>
              </button>
            )}

            {leftHeaderActions}

            {/* Column Visibility Selector */}
            {columns && columns.length > 0 && onVisibleColumnsChange && (
              <ColumnVisibilityToggle
                allColumns={columns.map((col) => ({
                  id: col.key || col.id,
                  label: col.label || col.key || col.id
                }))}
                visibleColumns={visibleColumns || columns.map((c) => c.key || c.id)}
                setVisibleColumns={onVisibleColumnsChange}
              />
            )}

            {/* Reset Filters */}
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="h-9 px-3 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] bg-[var(--color-surface)] dark:bg-[#1D212C] border border-[var(--color-border)] dark:border-[#2A2F3D] rounded-lg hover:bg-[var(--color-surface-2)] dark:text-[#A0A6B5] dark:hover:text-[#E6E8EE] dark:hover:bg-[#222736] transition-colors flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer"
                title="Reset all filters"
              >
                <RotateCcw size={14} />
                <span>Reset</span>
              </button>
            )}

            {/* Advanced Filters Toggle */}
            {hasAdvancedFilters && (
              <button
                type="button"
                onClick={onToggleAdvanced}
                className={`h-9 px-3 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 active:scale-95 cursor-pointer ${isAdvancedOpen || activeAdvancedCount > 0
                    ? 'bg-[var(--color-surface-2)] border-[var(--color-border)] text-[var(--color-text-primary)] shadow-xs dark:bg-[#222736] dark:border-[#4C8DFF]/50 dark:text-[#E6E8EE]'
                    : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text-primary)] shadow-2xs dark:bg-[#1D212C] dark:border-[#2A2F3D] dark:text-[#A0A6B5] dark:hover:text-[#E6E8EE] dark:hover:bg-[#222736]'
                  }`}
              >
                <SlidersHorizontal size={14} />
                <span>Advanced Filters</span>
                {activeAdvancedCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-white dark:bg-[#4C8DFF] text-[10px] flex items-center justify-center font-bold ml-0.5">
                    {activeAdvancedCount}
                  </span>
                )}
                {isAdvancedOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}

            {/* Refresh Button */}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="h-9 w-9 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] bg-[var(--color-surface)] dark:bg-[#1D212C] border border-[var(--color-border)] dark:border-[#2A2F3D] rounded-lg hover:bg-[var(--color-surface-2)] dark:text-[#A0A6B5] dark:hover:text-[#E6E8EE] dark:hover:bg-[#222736] flex items-center justify-center transition-colors active:scale-95 shadow-2xs cursor-pointer"
                title="Refresh List"
              >
                <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              </button>
            )}

            {headerActions}
          </div>
        </div>

        {/* ── MOBILE TOOLBAR (< sm screens) ── */}
          <div className="sm:hidden space-y-2">
            {/* 1. Full-Width Search Input at Top */}
            {searchable && (
              <div className="w-full">
                <DataTableSearch
                  value={searchValue}
                  onChange={onSearchChange}
                  placeholder={searchPlaceholder}
                  debounceMs={searchDebounceMs}
                  createOption={effectiveCreateOption}
                  searchAction={effectiveSearchAction}
                  data={data}
                  className="w-full"
                />
              </div>
            )}

                {/* 2. Compact Mobile Controls Bar */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
                    {/* Selection Count Pill */}
                    {selectable && selectedCount > 0 && (
                        <div className="flex items-center gap-1 px-2.5 h-9 bg-[var(--color-primary)] text-white dark:bg-[#4C8DFF] rounded-lg text-xs font-semibold shadow-2xs shrink-0 whitespace-nowrap">
                          <span>{selectedCount} selected</span>
                          {onClearSelection && (
                            <button
                              type="button"
                              onClick={onClearSelection}
                              className="p-0.5 text-white hover:bg-white/20 rounded ml-0.5 transition-colors cursor-pointer inline-flex items-center justify-center"
                              style={{ color: '#FFFFFF' }}
                              aria-label="Clear selection"
                            >
                              <X size={13} strokeWidth={2.5} color="#FFFFFF" />
                            </button>
                          )}
                        </div>
            )}

                        {/* Mobile Bulk Actions (if rows selected) */}
                        {selectable && selectedCount > 0 && permittedBulkActions && permittedBulkActions.length > 0 && (
                            <div className="flex items-center gap-1 shrink-0">
                              {permittedBulkActions.map((action) => (
                                <button
                                  key={action.key || action.id || action.label}
                                  type="button"
                                  onClick={() => action.onClick && action.onClick(selectedRows)}
                                  disabled={action.disabled}
                                  className="h-9 px-2 text-xs font-semibold rounded-lg border bg-white dark:bg-[#1D212C] border-zinc-200 dark:border-[#2A2F3D] text-zinc-700 dark:text-[#E6E8EE] flex items-center gap-1 shadow-2xs active:scale-95"
                                >
                                  {action.icon}
                                  <span>{action.label}</span>
                                </button>
                              ))}
                            </div>
            )}

                              {/* Compact Filters Button (Opens Collapsible Filter Panel) */ }
            {((filters && filters.length > 0) || hasAdvancedFilters) && (
                              <button
                                type="button"
                onClick={() => setIsMobileFilterOpen((prev) => !prev)}
                                className={`h-9 px-2.5 xs:px-3 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 active:scale-95 cursor-pointer shrink-0 shadow-2xs ${isMobileFilterOpen || activeFilterCount > 0
                                    ? 'bg-zinc-100 border-zinc-400 text-zinc-900 font-bold dark:bg-[#222736] dark:border-[#4C8DFF] dark:text-[#4C8DFF]'
                                    : 'bg-white dark:bg-[#1D212C] border-zinc-200 dark:border-[#2A2F3D] text-zinc-700 dark:text-[#A0A6B5] hover:bg-zinc-50 dark:hover:bg-[#222736]'
                                  }`}
                                aria-expanded={isMobileFilterOpen}
                                aria-label="Toggle filters"
                              >
                                <SlidersHorizontal size={14} className={activeFilterCount > 0 ? 'text-primary dark:text-[#4C8DFF]' : ''} />
                                <span>Filters</span>
                                  { activeFilterCount > 0 && (
                                    <span className="w-4 h-4 rounded-full bg-[var(--color-primary)] text-white dark:bg-[#4C8DFF] text-[10px] flex items-center justify-center font-bold">
                                      {activeFilterCount}
                                    </span>
                                  )}
                                <ChevronDown size={13} className={`transition-transform duration-200 ${isMobileFilterOpen ? 'rotate-180' : ''}`} />
                              </button>
                            )}

                          {/* Unified Mobile Tools Button */}
                          {(onExport || onReset || onRefresh || (columns && columns.length > 0 && onVisibleColumnsChange)) && (
                            <button
                              type="button"
                              onClick={() => setMobileToolsOpen(true)}
                              className="h-9 px-2.5 xs:px-3 text-xs font-semibold text-zinc-700 dark:text-[#E6E8EE] bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#222736] flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer shrink-0"
                              aria-label="Table tools and options"
                            >
                              <Settings2 size={14} />
                              <span>Tools</span>
                            </button>
                          )}

                          {/* Refresh Shortcut on Mobile */}
                          {onRefresh && (
                            <button
                              type="button"
                              onClick={onRefresh}
                              className="h-9 w-9 text-zinc-600 dark:text-[#A0A6B5] bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#222736] flex items-center justify-center active:scale-95 shadow-2xs cursor-pointer shrink-0"
                              title="Refresh List"
                              aria-label="Refresh list"
                            >
                              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                            </button>
                          )}
                        </div>

                        {/* Right: Primary Action Button (e.g. + New Customer) */}
                        {headerActions && (
                          <div className="shrink-0 flex items-center ml-auto">
                            {headerActions}
                          </div>
                        )}
                      </div>

        {/* 3. Collapsible Filter Panel (< sm) */}
                    {isMobileFilterOpen && (
                      <div className="p-3.5 bg-zinc-50/90 dark:bg-[#161922] border border-zinc-200/90 dark:border-[#2A2F3D] rounded-xl space-y-3 animate-fade-in shadow-2xs">
                        {/* Panel Header */}
                        <div className="flex items-center justify-between pb-2 border-b border-zinc-200/60 dark:border-[#2A2F3D]">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-[#E6E8EE]">
                              Filter Records
                            </span>
                            {activeFilterCount > 0 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary dark:bg-[#4C8DFF]/15 dark:text-[#4C8DFF]">
                                {activeFilterCount} Active
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsMobileFilterOpen(false)}
                            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200"
                            aria-label="Close filters panel"
                          >
                            <X size={15} />
                          </button>
                        </div>

                        {/* Panel Form Fields */}
                        <div className="space-y-2.5">
                          {/* Standalone Filters (e.g., Status dropdown) */}
                          {standaloneFilters.map((filter) => {
                            const filterKey = filter.key || filter.id;
                            const value = filterValues[filterKey] !== undefined ? filterValues[filterKey] : '';

                            if (filter.type === 'select') {
                              const hasEmptyOption = (filter.options || []).some(
                                (opt) => opt.value === '' || opt.value === null || opt.value === undefined
                              );
                              const defaultAllLabel = filter.placeholder || `All ${filter.label || 'Options'}`;

                              return (
                                <div key={filterKey} className="space-y-1">
                                  {filter.label && (
                                    <label className="text-[10px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider block">
                                      {filter.label}
                                    </label>
                                  )}
                                  <CustomSelect
                                    value={value !== null && value !== undefined ? String(value) : ''}
                                    onChange={(e) => onFilterChange && onFilterChange(filterKey, e.target.value)}
                                    searchable={filter.searchable || false}
                                    placeholder={defaultAllLabel}
                                    buttonClassName="w-full h-9 px-3 bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-xs font-medium text-zinc-800 dark:text-[#E6E8EE] focus:border-zinc-400 dark:focus:border-[#4C8DFF] outline-none transition-colors cursor-pointer"
                                  >
                                    {!filter.hideAllOption && !hasEmptyOption && (
                                      <option value="">{defaultAllLabel}</option>
                                    )}
                                    {(filter.options || []).map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </CustomSelect>
                                </div>
                              );
                            }

                            return (
                              <div key={filterKey} className="space-y-1">
                                {filter.label && (
                                  <label className="text-[10px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider block">
                                    {filter.label}
                                  </label>
                                )}
                                <input
                                  type={filter.type || 'text'}
                                  placeholder={filter.placeholder || filter.label}
                                  value={value}
                                  onChange={(e) => onFilterChange && onFilterChange(filterKey, e.target.value)}
                                  min={filter.min}
                                  max={filter.max}
                                  step={filter.step}
                                  className="w-full h-9 px-3 bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-xs text-zinc-800 dark:text-[#E6E8EE] placeholder-zinc-400 dark:placeholder-[#6B7184] outline-none transition-colors"
                                />
                              </div>
                            );
                          })}

                          {/* Paired Min / Max Fields in Clean 2-Column Grid */}
                          {pairedMinMaxFilters.map((pair, pIdx) => {
                            const minKey = pair.min.key || pair.min.id;
                            const maxKey = pair.max.key || pair.max.id;
                            const minVal = filterValues[minKey] !== undefined ? filterValues[minKey] : '';
                            const maxVal = filterValues[maxKey] !== undefined ? filterValues[maxKey] : '';

                            return (
                              <div key={pIdx} className="grid grid-cols-2 gap-2.5">
                                {/* Min Field */}
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider block truncate">
                                    {pair.min.label || 'Min'}
                                  </label>
                                  <input
                                    type={pair.min.type || 'number'}
                                    placeholder={pair.min.placeholder || 'Min'}
                                    value={minVal}
                                    onChange={(e) => onFilterChange && onFilterChange(minKey, e.target.value)}
                                    className="w-full h-9 px-3 bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-xs text-zinc-800 dark:text-[#E6E8EE] placeholder-zinc-400 dark:placeholder-[#6B7184] outline-none transition-colors"
                                  />
                                </div>

                                {/* Max Field */}
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider block truncate">
                                    {pair.max.label || 'Max'}
                                  </label>
                                  <input
                                    type={pair.max.type || 'number'}
                                    placeholder={pair.max.placeholder || 'Max'}
                                    value={maxVal}
                                    onChange={(e) => onFilterChange && onFilterChange(maxKey, e.target.value)}
                                    className="w-full h-9 px-3 bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-xs text-zinc-800 dark:text-[#E6E8EE] placeholder-zinc-400 dark:placeholder-[#6B7184] outline-none transition-colors"
                                  />
                                </div>
                              </div>
                            );
                          })}

                          {/* Advanced Filter Drawer Trigger (if configured) */}
                          {hasAdvancedFilters && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsMobileFilterOpen(false);
                                if (onToggleAdvanced) onToggleAdvanced();
                              }}
                              className="w-full py-2 px-3 text-xs font-semibold rounded-lg border border-dashed border-zinc-300 dark:border-[#2A2F3D] text-primary dark:text-[#4C8DFF] hover:bg-white dark:hover:bg-[#1D212C] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <SlidersHorizontal size={13} />
                              <span>{isAdvancedOpen ? 'Close Advanced Filter Drawer' : 'More Advanced Filters (Contact, Address, Dates) →'}</span>
                            </button>
                          )}
                        </div>

                        {/* Panel Action Buttons: Clear & Apply */}
                        <div className="pt-2.5 border-t border-zinc-200/60 dark:border-[#2A2F3D] flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (onReset) onReset();
                              setIsMobileFilterOpen(false);
                            }}
                            className="h-8.5 px-3 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1D212C] text-zinc-700 dark:text-[#E6E8EE] hover:bg-zinc-100 dark:hover:bg-[#222736] flex items-center gap-1.5 active:scale-95 transition-colors cursor-pointer"
                          >
                            <RotateCcw size={13} />
                            <span>Clear Filters</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsMobileFilterOpen(false)}
                            className="h-8.5 px-4 text-xs font-semibold rounded-lg bg-zinc-900 text-white dark:bg-[#4C8DFF] dark:text-white hover:bg-zinc-800 dark:hover:bg-[#6AA1FF] flex items-center gap-1.5 active:scale-95 shadow-2xs transition-colors cursor-pointer"
                          >
                            <Check size={14} />
                            <span>Apply Filters</span>
                          </button>
                        </div>
                      </div>
        )}
                </div>

                {/* ── MOBILE TOOLS BOTTOM SHEET MODAL ── */}
                {mobileToolsOpen && createPortal(
                  <div className="fixed inset-0 z-[9999] flex flex-col justify-end">
                    {/* Dimmed Backdrop */}
                    <div aria-hidden="true"
                      className="fixed inset-0 bg-black/50 backdrop-blur-2xs transition-opacity animate-fade-in"
                      onClick={() => {
                        setMobileToolsOpen(false);
                        setMobileColumnsOpen(false);
                      }}
                    />

                    {/* Bottom Sheet Modal */}
                    <div
                      className="relative w-full bg-white dark:bg-[#161922] border-t border-zinc-200 dark:border-[#2A2F3D] rounded-t-2xl shadow-sm safe-pb max-h-[85dvh] flex flex-col z-10 animate-slide-up"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Table tools and settings"
                    >
                      {/* Drag Handle */}
                      <div className="w-12 h-1.5 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto my-2.5 shrink-0" />

                      {/* Sheet Header */}
                      <div className="px-5 py-2.5 border-b border-zinc-100 dark:border-[#2A2F3D] flex items-center justify-between shrink-0">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">
                          {mobileColumnsOpen ? 'Configure Columns' : 'Table Tools & Actions'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileToolsOpen(false);
                            setMobileColumnsOpen(false);
                          }}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#222736] transition-colors"
                          aria-label="Close tools"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      {/* Sheet Body */}
                      <div className="p-4 overflow-y-auto touch-scroll space-y-2 flex-1">
                        {!mobileColumnsOpen ? (
                          <>
                            {/* Export Action */}
                            {onExport && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileToolsOpen(false);
                                  onExport();
                                }}
                                className="w-full min-h-[44px] px-4 py-3 rounded-xl flex items-center justify-between bg-zinc-50/70 dark:bg-[#1D212C] hover:bg-zinc-100 dark:hover:bg-[#222736] border border-zinc-200/80 dark:border-[#2A2F3D] transition-colors active:scale-[0.98]"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                    <Download size={16} />
                                  </div>
                                  <div className="text-left">
                                    <p className="text-xs font-bold text-zinc-800 dark:text-[#E6E8EE]">
                                      {exportLabel} {selectedCount > 0 ? `(${selectedCount} Selected)` : `All (${data.length})`}
                                    </p>
                                    <p className="text-[10px] text-zinc-400 dark:text-[#6B7184]">
                                      Download records to CSV / Excel spreadsheet
                                    </p>
                                  </div>
                                </div>
                              </button>
                            )}

                            {/* Column Visibility Selector Option */}
                            {columns && columns.length > 0 && onVisibleColumnsChange && (
                              <button
                                type="button"
                                onClick={() => setMobileColumnsOpen(true)}
                                className="w-full min-h-[44px] px-4 py-3 rounded-xl flex items-center justify-between bg-zinc-50/70 dark:bg-[#1D212C] hover:bg-zinc-100 dark:hover:bg-[#222736] border border-zinc-200/80 dark:border-[#2A2F3D] transition-colors active:scale-[0.98]"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-[#4C8DFF] flex items-center justify-center shrink-0">
                                    <SlidersHorizontal size={16} />
                                  </div>
                                  <div className="text-left">
                                    <p className="text-xs font-bold text-zinc-800 dark:text-[#E6E8EE]">
                                      Column Visibility
                                    </p>
                                    <p className="text-[10px] text-zinc-400 dark:text-[#6B7184]">
                                      {safeVisibleColumns.length} of {columns.length} columns active
                                    </p>
                                  </div>
                                </div>
                                <span className="text-xs text-zinc-400 font-semibold">Customize →</span>
                              </button>
                            )}

                            {/* Reset Filters Option */}
                            {onReset && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileToolsOpen(false);
                                  onReset();
                                }}
                                className="w-full min-h-[44px] px-4 py-3 rounded-xl flex items-center justify-between bg-zinc-50/70 dark:bg-[#1D212C] hover:bg-zinc-100 dark:hover:bg-[#222736] border border-zinc-200/80 dark:border-[#2A2F3D] transition-colors active:scale-[0.98]"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-[#F5B544] flex items-center justify-center shrink-0">
                                    <RotateCcw size={16} />
                                  </div>
                                  <div className="text-left">
                                    <p className="text-xs font-bold text-zinc-800 dark:text-[#E6E8EE]">
                                      Reset All Filters
                                    </p>
                                    <p className="text-[10px] text-zinc-400 dark:text-[#6B7184]">
                                      Clear search queries and return to default view
                                    </p>
                                  </div>
                                </div>
                              </button>
                            )}

                            {/* Refresh Table Option */}
                            {onRefresh && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileToolsOpen(false);
                                  onRefresh();
                                }}
                                className="w-full min-h-[44px] px-4 py-3 rounded-xl flex items-center justify-between bg-zinc-50/70 dark:bg-[#1D212C] hover:bg-zinc-100 dark:hover:bg-[#222736] border border-zinc-200/80 dark:border-[#2A2F3D] transition-colors active:scale-[0.98]"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-[#161922] text-zinc-700 dark:text-[#E6E8EE] flex items-center justify-center shrink-0">
                                    <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                                  </div>
                                  <div className="text-left">
                                    <p className="text-xs font-bold text-zinc-800 dark:text-[#E6E8EE]">
                                      Refresh Data
                                    </p>
                                    <p className="text-[10px] text-zinc-400 dark:text-[#6B7184]">
                                      Fetch the newest records from the server
                                    </p>
                                  </div>
                                </div>
                              </button>
                            )}
                          </>
                        ) : (
                          /* Sub-view: Column Visibility Checklist */
                          <div className="space-y-1">
                            <div className="flex items-center justify-between pb-2 mb-1 border-b border-zinc-100 dark:border-[#2A2F3D]">
                              <button
                                type="button"
                                onClick={() => setMobileColumnsOpen(false)}
                                className="text-xs font-bold text-primary dark:text-[#4C8DFF]"
                              >
                                ← Back to Tools
                              </button>
                              <span className="text-[10px] text-zinc-400">
                                Tap to show/hide
                              </span>
                            </div>

                            {columns.map((col, idx) => {
                              const colKey = col.key || col.id;
                              const isVisible = safeVisibleColumns.includes(colKey);
                              const label = col.label || col.header || colKey || `Column ${idx + 1}`;

                              return (
                                <button
                                  key={colKey}
                                  type="button"
                                  onClick={() => toggleColumnVisibility(colKey)}
                                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-[#1D212C] transition-colors text-left"
                                >
                                  <span className="text-xs font-medium text-zinc-800 dark:text-[#E6E8EE]">
                                    {label}
                                  </span>
                                  <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${isVisible
                                      ? 'bg-zinc-900 dark:bg-[#4C8DFF] border-zinc-900 dark:border-[#4C8DFF]'
                                      : 'border-zinc-300 dark:border-[#2A2F3D] bg-white dark:bg-[#161922]'
                                    }`}>
                                    {isVisible && <Check size={13} className="text-white stroke-[3]" />}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Cancel / Done Button */}
                      <div className="p-3 border-t border-zinc-100 dark:border-[#2A2F3D] shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileToolsOpen(false);
                            setMobileColumnsOpen(false);
                          }}
                          className="w-full h-11 rounded-xl bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#E6E8EE] font-semibold text-xs hover:bg-zinc-200 dark:hover:bg-[#222736] active:scale-[0.98] transition-colors"
                        >
                          {mobileColumnsOpen ? 'Done' : 'Close'}
                        </button>
                      </div>
                    </div>
                  </div>,
                  document.body
                )}
              </div>
              );
}
