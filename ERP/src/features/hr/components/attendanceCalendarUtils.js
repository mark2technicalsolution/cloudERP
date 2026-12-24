/**
 * Pure calendar display helpers for AttendanceCalendarView.
 * Distinguishes missing punch-in, missing punch-out, and ongoing shifts
 * from ordinary full-day attendance without mutating backend records.
 */

export const MISSING_PUNCH_CELL_META = {
  cellCls: 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60',
  badgeCls: 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300/70 dark:border-amber-700/60',
  dotCls: 'bg-amber-500',
};

export function getMissingPunchInfo(record, dateKey, todayKey, now = new Date()) {
  if (!record) {
    return {
      isMissingPunch: false,
      missingType: null,
      warningLabel: null,
      shortBadge: null,
      isOngoingShift: false,
    };
  }

  const hasIn = Boolean(record.checkInTime);
  const hasOut = Boolean(record.checkOutTime);
  const flagged = Boolean(record.isMissingPunch);

  if ((!hasIn && hasOut) || (flagged && !hasIn && hasOut)) {
    return {
      isMissingPunch: true,
      missingType: 'IN',
      warningLabel: 'Missing Punch In',
      shortBadge: 'MPI',
      isOngoingShift: false,
    };
  }

  if ((hasIn && !hasOut) || (flagged && !hasOut)) {
    let isOngoingShift = false;
    if (dateKey && todayKey && dateKey === todayKey) {
      if (!record.shiftEndAt) {
        isOngoingShift = true;
      } else {
        const shiftEndMs = new Date(record.shiftEndAt).getTime();
        isOngoingShift = Number.isFinite(shiftEndMs) && now.getTime() < shiftEndMs;
      }
    }
    return {
      isMissingPunch: true,
      missingType: 'OUT',
      warningLabel: 'Missing Punch Out',
      shortBadge: 'MPO',
      isOngoingShift,
    };
  }

  if (flagged) {
    return {
      isMissingPunch: true,
      missingType: 'UNKNOWN',
      warningLabel: 'Missing Punch',
      shortBadge: 'MP',
      isOngoingShift: false,
    };
  }

  return {
    isMissingPunch: false,
    missingType: null,
    warningLabel: null,
    shortBadge: null,
    isOngoingShift: false,
  };
}
