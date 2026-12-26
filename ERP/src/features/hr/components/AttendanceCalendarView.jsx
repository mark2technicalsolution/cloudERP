import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  User,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useAppSelector } from '../../../app/hooks';
import { selectCurrentUser } from '../../auth/authSlice';
import {
  useGetAttendanceRecordsQuery,
  useGetEmployeesQuery,
  useGetHolidaysQuery,
} from '../../../api/hr';
import { getMissingPunchInfo, MISSING_PUNCH_CELL_META } from './attendanceCalendarUtils.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_META = {
  PRESENT: {
    label: 'Present',
    short: 'P',
    cellCls: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50',
    badgeCls: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
    dotCls: 'bg-emerald-500',
  },
  WORK_FROM_HOME: {
    label: 'WFH',
    short: 'WFH',
    cellCls: 'bg-teal-50 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800/50',
    badgeCls: 'bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300',
    dotCls: 'bg-teal-500',
  },
  ABSENT: {
    label: 'Absent',
    short: 'A',
    cellCls: 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50',
    badgeCls: 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300',
    dotCls: 'bg-rose-500',
  },
  HALF_DAY: {
    label: 'Half Day',
    short: 'HD',
    cellCls: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50',
    badgeCls: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300',
    dotCls: 'bg-amber-500',
  },
  LATE: {
    label: 'Late',
    short: 'L',
    cellCls: 'bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800/50',
    badgeCls: 'bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300',
    dotCls: 'bg-orange-500',
  },
  LEAVE: {
    label: 'On Leave',
    short: 'LV',
    cellCls: 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/50',
    badgeCls: 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300',
    dotCls: 'bg-sky-500',
  },
  ON_LEAVE: {
    label: 'On Leave',
    short: 'LV',
    cellCls: 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/50',
    badgeCls: 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300',
    dotCls: 'bg-sky-500',
  },
  HOLIDAY: {
    label: 'Holiday',
    short: 'H',
    cellCls: 'bg-zinc-100/80 dark:bg-[#1C202B] border-zinc-200 dark:border-[#2A2F3D]',
    badgeCls: 'bg-zinc-200 dark:bg-[#2A2F3D] text-zinc-700 dark:text-zinc-300',
    dotCls: 'bg-zinc-400',
  },
  WEEKLY_OFF: {
    label: 'Week Off',
    short: 'WO',
    cellCls: 'bg-zinc-50 dark:bg-[#161922] border-zinc-200 dark:border-[#2A2F3D]',
    badgeCls: 'bg-zinc-100 dark:bg-[#232836] text-zinc-600 dark:text-zinc-400',
    dotCls: 'bg-zinc-400',
  },
};

function toArray(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.content)) return res.data.content;
  if (Array.isArray(res?.content)) return res.content;
  return [];
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateKey(year, monthIndex, day) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function formatTime(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '-';
  }
}

export default function AttendanceCalendarView({ companyId }) {
  const currentUser = useAppSelector(selectCurrentUser);
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedDateKey, setSelectedDateKey] = useState(
    formatDateKey(today.getFullYear(), today.getMonth(), today.getDate())
  );

  const { data: employeesRes, isLoading: isEmpLoading } = useGetEmployeesQuery(
    { page: 1, size: 200, companyId },
    { skip: !companyId }
  );
  const employees = useMemo(() => toArray(employeesRes), [employeesRes]);

  // Auto-select logged-in employee if matched, otherwise first employee
  useEffect(() => {
    if (selectedEmployeeId || employees.length === 0) return;
    const userEmail = (currentUser?.email || '').toLowerCase();
    const userId = currentUser?.id || currentUser?.userId;
    const matched = employees.find(
      (e) =>
        (userId && (e.userId === userId || e.ssoUserId === userId || e.id === userId)) ||
        (userEmail && (e.email || e.workEmail || '').toLowerCase() === userEmail)
    );
    setSelectedEmployeeId((matched || employees[0]).id);
  }, [employees, selectedEmployeeId, currentUser]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmployeeId) || null,
    [employees, selectedEmployeeId]
  );

  const searchFilter = selectedEmployee?.employeeCode || selectedEmployee?.fullName || '';

  const { data: recordsRes, isFetching: isRecordsLoading } = useGetAttendanceRecordsQuery(
    { page: 1, size: 500, search: searchFilter || undefined, companyId },
    { skip: !companyId }
  );
  const allRecords = useMemo(() => toArray(recordsRes), [recordsRes]);

  const { data: holidaysRes } = useGetHolidaysQuery(
    { page: 1, size: 100, companyId },
    { skip: !companyId }
  );
  const holidays = useMemo(() => toArray(holidaysRes), [holidaysRes]);

  const holidayMap = useMemo(() => {
    const map = {};
    holidays.forEach((h) => {
      const dateStr = (h.holidayDate || h.date || '').slice(0, 10);
      if (dateStr) map[dateStr] = h;
    });
    return map;
  }, [holidays]);

  const monthPrefix = `${viewYear}-${pad2(viewMonth + 1)}`;

  const employeeMonthRecords = useMemo(() => {
    const map = {};
    allRecords.forEach((rec) => {
      if (selectedEmployeeId && rec.employeeId && rec.employeeId !== selectedEmployeeId) return;
      const dateStr = (rec.attendanceDate || '').slice(0, 10);
      if (dateStr.startsWith(monthPrefix)) {
        map[dateStr] = rec;
      }
    });
    return map;
  }, [allRecords, selectedEmployeeId, monthPrefix]);

  const summary = useMemo(() => {
    const counts = {
      present: 0,
      absent: 0,
      halfDay: 0,
      late: 0,
      leave: 0,
      off: 0,
      workHours: 0,
    };
    Object.values(employeeMonthRecords).forEach((rec) => {
      const st = String(rec.status || '').toUpperCase();
      if (st === 'PRESENT' || st === 'WORK_FROM_HOME') counts.present += 1;
      else if (st === 'ABSENT') counts.absent += 1;
      else if (st === 'HALF_DAY') counts.halfDay += 1;
      else if (st === 'LATE') counts.late += 1;
      else if (st === 'LEAVE' || st === 'ON_LEAVE') counts.leave += 1;
      else if (st === 'HOLIDAY' || st === 'WEEKLY_OFF') counts.off += 1;
      counts.workHours += Number(rec.workingHours || 0);
    });
    return counts;
  }, [employeeMonthRecords]);

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push({ empty: true, key: `empty-start-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateKey = formatDateKey(viewYear, viewMonth, d);
      cells.push({
        empty: false,
        day: d,
        dateKey,
        record: employeeMonthRecords[dateKey] || null,
        holiday: holidayMap[dateKey] || null,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ empty: true, key: `empty-end-${cells.length}` });
    }
    return cells;
  }, [viewYear, viewMonth, employeeMonthRecords, holidayMap]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateKey(formatDateKey(today.getFullYear(), today.getMonth(), today.getDate()));
  };

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const selectedRecord = employeeMonthRecords[selectedDateKey] || null;
  const selectedHoliday = holidayMap[selectedDateKey] || null;
  const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div className="flex flex-col flex-1 gap-0 overflow-auto min-h-0 bg-[var(--color-surface)]">
      {/* Controls & Summary Bar */}
      <div className="bg-[var(--color-surface)] border-b border-[var(--color-border)] rounded-none px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <User size={15} className="text-[var(--color-primary)] shrink-0" />
            <label htmlFor="attendance-employee-select" className="text-xs font-semibold text-[var(--color-text-muted)]">
              Employee:
            </label>
            <select
              id="attendance-employee-select"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              disabled={isEmpLoading || employees.length === 0}
              className="h-8 px-2.5 text-xs rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] min-w-[200px]"
            >
              {employees.length === 0 ? (
                <option value="">No employees found</option>
              ) : (
                employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employeeCode ? `${emp.employeeCode} — ` : ''}
                    {emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="h-8 w-8 flex items-center justify-center rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] min-w-[140px] text-center">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="h-8 w-8 flex items-center justify-center rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="btn-secondary text-xs h-8 px-2.5 ml-1"
            >
              Today
            </button>
          </div>
        </div>

        {/* Monthly Counters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold">
            Present: {summary.present}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 font-semibold">
            Absent: {summary.absent}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 font-semibold">
            Half Day / Late: {summary.halfDay + summary.late}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 font-semibold">
            Leave: {summary.leave}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[var(--color-surface-2)] text-[var(--color-text-primary)] font-semibold font-mono tabular-nums">
            {summary.workHours.toFixed(1)}h Worked
          </span>
        </div>
      </div>

      {/* Main Calendar + Day Details Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-0 flex-1 min-h-0 items-stretch bg-[var(--color-surface)]">
        <div className="xl:col-span-3 flex flex-col bg-[var(--color-surface)] border-b xl:border-b-0 xl:border-r border-[var(--color-border)] rounded-none overflow-hidden min-w-0">
          <div className="grid grid-cols-7 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/60">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 flex-1">
            {calendarDays.map((cell) => {
              if (cell.empty) {
                return (
                  <div
                    key={cell.key}
                    className="min-h-[76px] sm:min-h-[86px] border-b border-r border-[var(--color-border)] bg-[var(--color-surface-2)]/20"
                  />
                );
              }

              const statusKey = cell.record?.status ? String(cell.record.status).toUpperCase() : null;
              const missingInfo = getMissingPunchInfo(cell.record, cell.dateKey, todayKey);
              const meta = missingInfo.isMissingPunch
                ? {
                    label: missingInfo.warningLabel,
                    short: missingInfo.shortBadge,
                    cellCls: MISSING_PUNCH_CELL_META.cellCls,
                    badgeCls: MISSING_PUNCH_CELL_META.badgeCls,
                  }
                : statusKey
                  ? STATUS_META[statusKey] || STATUS_META.PRESENT
                  : cell.holiday
                    ? STATUS_META.HOLIDAY
                    : null;
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  className={`min-h-[76px] sm:min-h-[86px] p-1.5 sm:p-2 border-b border-r border-[var(--color-border)] text-left flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    meta ? meta.cellCls : 'hover:bg-[var(--color-surface-2)]/40'
                  } ${isSelected ? 'ring-2 ring-inset ring-[var(--color-primary)]' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isToday
                          ? 'px-1.5 py-0.5 rounded bg-[var(--color-primary)] text-white'
                          : 'text-[var(--color-text-primary)]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {meta && (
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${meta.badgeCls}`}>
                        {meta.short}
                      </span>
                    )}
                  </div>

                  {cell.record ? (
                    <div className="mt-1 space-y-0.5 w-full">
                      <p className="text-[11px] font-medium text-[var(--color-text-primary)] truncate">
                        {meta?.label || cell.record.status}
                      </p>
                      {missingInfo.isMissingPunch ? (
                        <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300 truncate">
                          {missingInfo.isOngoingShift ? 'Shift in progress' : 'Action needed'}
                        </p>
                      ) : (cell.record.workingHours !== null && cell.record.workingHours !== undefined) ? (
                        <p className="text-[10px] font-mono text-[var(--color-text-muted)] truncate">
                          {Number(cell.record.workingHours).toFixed(1)}h
                        </p>
                      ) : null}
                    </div>
                  ) : cell.holiday ? (
                    <p className="text-[10px] text-[var(--color-text-muted)] truncate mt-1">
                      {cell.holiday.name || cell.holiday.title || 'Holiday'}
                    </p>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="px-3 py-2.5 border-t border-[var(--color-border)] bg-[var(--color-surface-2)]/30 flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-text-muted)]">
            {[
              { label: 'Present', dot: 'bg-emerald-500' },
              { label: 'Absent', dot: 'bg-rose-500' },
              { label: 'Half Day', dot: 'bg-amber-500' },
              { label: 'Late', dot: 'bg-orange-500' },
              { label: 'On Leave', dot: 'bg-sky-500' },
              { label: 'WFH', dot: 'bg-teal-500' },
              { label: 'Missing Punch', dot: 'bg-amber-500' },
              { label: 'Holiday / Off', dot: 'bg-zinc-400' },
            ].map((l) => (
              <span key={l.label} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${l.dot}`} />
                {l.label}
              </span>
            ))}
            {isRecordsLoading && <span className="ml-auto">Refreshing records...</span>}
          </div>
        </div>

        {/* Selected Day Detail Panel */}
        <div className="bg-[var(--color-surface)] rounded-none p-4 space-y-3 min-w-0">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2.5">
            <div className="flex items-center gap-2">
              <CalendarIcon size={15} className="text-[var(--color-primary)]" />
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
                {new Date(`${selectedDateKey}T00:00:00`).toLocaleDateString(undefined, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </h3>
            </div>
          </div>

          {selectedRecord ? (
            <div className="space-y-3 text-xs">
              {(() => {
                const detailMissing = getMissingPunchInfo(selectedRecord, selectedDateKey, todayKey);
                if (!detailMissing.isMissingPunch) return null;
                return (
                  <div className="flex items-start gap-2 p-2 rounded border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">{detailMissing.warningLabel}</p>
                      <p className="text-[11px] opacity-90">
                        {detailMissing.isOngoingShift
                          ? 'Ongoing shift — check-out punch pending.'
                          : 'Incomplete punch record — regularize missing punch.'}
                      </p>
                    </div>
                  </div>
                );
              })()}
              <div className="flex items-center justify-between">
                <span className="text-[var(--color-text-muted)]">Status</span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    (STATUS_META[String(selectedRecord.status || '').toUpperCase()] || STATUS_META.PRESENT).badgeCls
                  }`}
                >
                  {(STATUS_META[String(selectedRecord.status || '').toUpperCase()] || STATUS_META.PRESENT).label}
                </span>
              </div>
              {selectedRecord.lateMinutes > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--color-text-muted)]">Late Arrival</span>
                  <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                    {selectedRecord.lateMinutes} min
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--color-border)]">
                <div>
                  <span className="text-[var(--color-text-muted)] block">Check In</span>
                  <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                    {formatTime(selectedRecord.checkInTime)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--color-text-muted)] block">Check Out</span>
                  <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                    {formatTime(selectedRecord.checkOutTime)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--color-text-muted)] block">Work Hours</span>
                  <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                    {selectedRecord.workingHours != null ? `${Number(selectedRecord.workingHours).toFixed(2)} hrs` : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--color-text-muted)] block">Overtime</span>
                  <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                    {selectedRecord.overtimeHours != null ? `${Number(selectedRecord.overtimeHours).toFixed(2)} hrs` : '-'}
                  </span>
                </div>
              </div>

              {(selectedRecord.branchName || selectedRecord.checkInSource) && (
                <div className="pt-2 border-t border-[var(--color-border)] space-y-1.5">
                  {selectedRecord.branchName && (
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--color-text-muted)] flex items-center gap-1">
                        <MapPin size={12} /> Branch
                      </span>
                      <span className="font-medium text-[var(--color-text-primary)]">{selectedRecord.branchName}</span>
                    </div>
                  )}
                  {selectedRecord.checkInSource && (
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--color-text-muted)] flex items-center gap-1">
                        <Clock size={12} /> Source
                      </span>
                      <span className="font-medium text-[var(--color-text-primary)]">{selectedRecord.checkInSource}</span>
                    </div>
                  )}
                </div>
              )}

              {selectedRecord.remarks && (
                <div className="pt-2 border-t border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block mb-1">Remarks</span>
                  <p className="text-[var(--color-text-primary)] bg-[var(--color-surface-2)]/50 p-2 rounded border border-[var(--color-border)]">
                    {selectedRecord.remarks}
                  </p>
                </div>
              )}
            </div>
          ) : selectedHoliday ? (
            <div className="py-4 text-center space-y-1.5 text-xs">
              <CheckCircle2 size={22} className="mx-auto text-[var(--color-primary)]" />
              <p className="font-semibold text-[var(--color-text-primary)]">
                {selectedHoliday.name || selectedHoliday.title || 'Company Holiday'}
              </p>
              <p className="text-[var(--color-text-muted)]">Scheduled public/company holiday.</p>
            </div>
          ) : (
            <div className="py-6 text-center space-y-1.5 text-xs text-[var(--color-text-muted)]">
              <AlertCircle size={22} className="mx-auto opacity-50" />
              <p>No attendance record logged for this date.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
