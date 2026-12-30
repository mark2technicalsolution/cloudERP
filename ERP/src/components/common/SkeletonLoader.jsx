import React from 'react';
import MarkLogo from './MarkLogo';

// ── Base shimmer box ────────────────────────────────────────────────────────
// Uses a pseudo-element sweep powered by Tailwind's animate-shimmer keyframe.
// Works by layering a translating gradient over a zinc-100 base.
export function SkeletonBox({ className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-zinc-100 dark:bg-[#1D212C] rounded-lg ${className}`}>
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 dark:via-white/5 to-transparent animate-shimmer" />
    </div>
  );
}

// ── Stat Card Skeleton ──────────────────────────────────────────────────────
export function StatCardSkeleton() {
  return (
    <div className="bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] rounded-2xl p-5 flex flex-col gap-4 overflow-hidden">
      <div className="flex items-center justify-between">
        <SkeletonBox className="h-4 w-28 rounded-full" />
        <SkeletonBox className="h-9 w-9 rounded-xl" />
      </div>
      <SkeletonBox className="h-8 w-36 rounded-lg" />
      <SkeletonBox className="h-3 w-20 rounded-full" />
    </div>
  );
}

// ── Table Skeleton ──────────────────────────────────────────────────────────
export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="w-full">
      {/* Header */}
      <div className="bg-zinc-50 dark:bg-[#1D212C] border-b border-zinc-200 dark:border-[#2A2F3D] px-4 py-3 flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <SkeletonBox key={i} className="h-3 flex-1 rounded-full" />
        ))}
      </div>
      {/* Rows */}
      <div className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
        {Array.from({ length: rows }).map((_, rIndex) => (
          <div key={rIndex} className="px-4 py-3.5 flex gap-4 items-center">
            {Array.from({ length: columns }).map((_, cIndex) => (
              <SkeletonBox
                key={cIndex}
                className={`h-3.5 rounded-full ${cIndex === 0 ? 'w-28' : cIndex === columns - 1 ? 'w-16' : 'flex-1'}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Table Row Skeleton (for use inside <tbody>) ─────────────────────────────
export function TableRowSkeleton({ rows = 3, columns = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIndex) => (
        <tr key={rIndex} className="border-b border-zinc-100 dark:border-[#2A2F3D]">
          {Array.from({ length: columns }).map((_, cIndex) => (
            <td key={cIndex} className="px-4 py-3.5">
              <SkeletonBox className={`h-3.5 rounded-full ${cIndex === 0 ? 'w-28' : 'w-3/4'}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ── Card Grid Skeleton ──────────────────────────────────────────────────────
export function CardSkeleton() {
  return (
    <div className="bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <SkeletonBox className="h-10 w-10 rounded-xl" />
        <SkeletonBox className="h-5 w-16 rounded-full" />
      </div>
      <div className="space-y-2 mt-2">
        <SkeletonBox className="h-6 w-1/2 rounded-lg" />
        <SkeletonBox className="h-3.5 w-3/4 rounded-full" />
      </div>
    </div>
  );
}

// ── List Skeleton ───────────────────────────────────────────────────────────
export function ListSkeleton({ items = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-[#161922] border border-zinc-100 dark:border-[#2A2F3D] rounded-xl">
          <SkeletonBox className="h-10 w-10 rounded-xl shrink-0" />
          <div className="flex-1 space-y-2">
            <SkeletonBox className="h-3.5 w-1/3 rounded-full" />
            <SkeletonBox className="h-3 w-1/2 rounded-full" />
          </div>
          <SkeletonBox className="h-6 w-16 rounded-full shrink-0" />
        </div>
      ))}
    </div>
  );
}

// ── Dashboard Header Skeleton ───────────────────────────────────────────────
export function DashboardHeaderSkeleton() {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBox className="h-7 w-48 rounded-lg" />
        <SkeletonBox className="h-4 w-64 rounded-full" />
      </div>
      <SkeletonBox className="h-9 w-28 rounded-xl shrink-0" />
    </div>
  );
}

// ── Full Finance Dashboard Skeleton ─────────────────────────────────────────
export function FinanceDashboardSkeleton() {
  return (
    <div className="space-y-6 animate-fade-in">
      <DashboardHeaderSkeleton />
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      {/* Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {[0, 1].map((i) => (
          <div key={i} className="bg-white dark:bg-[#161922] border border-zinc-200/80 dark:border-[#2A2F3D] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-100 dark:border-[#2A2F3D] flex items-center justify-between">
              <div className="space-y-1.5">
                <SkeletonBox className="h-4 w-36 rounded-full" />
                <SkeletonBox className="h-3 w-24 rounded-full" />
              </div>
              <SkeletonBox className="h-8 w-8 rounded-xl" />
            </div>
            <TableSkeleton rows={4} columns={4} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Page-level loader (Suspense / route transitions) ────────────────────────
export function PageLoader({ message = 'Loading…', className = '' }) {
  // Strip trailing dots for custom animated dots
  const cleanMessage = message.replace(/\.+$/, '').replace(/…$/, '');

  return (
    <div
      className={`flex flex-col items-center justify-center w-full flex-1 min-h-[75vh] sm:min-h-[80vh] py-12 gap-7 select-none ${className}`}
      role="status"
      aria-live="polite"
    >
      {/* Center Orbital Spinner + Nexmool Logo */}
      <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
        {/* Soft Ambient Halo (Brand Emerald -> Violet Glow) */}
        <div
          className="absolute -inset-2 rounded-full blur-2xl pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(27,107,83,0.18) 0%, rgba(118,68,225,0.14) 65%, transparent 100%)',
            animation: 'loader-breathe 2.6s ease-in-out infinite',
          }}
        />

        {/* Subtle Static Track */}
        <div
          className="absolute inset-0 rounded-full border"
          style={{ borderColor: 'var(--color-border)' }}
        />

        {/* Smooth Emerald-to-Violet Gradient Arc Ring */}
        <svg
          className="absolute inset-0 w-24 h-24 -rotate-90"
          viewBox="0 0 96 96"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ animation: 'loader-spin 1.25s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="pageLoaderArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#083828" stopOpacity="0" />
              <stop offset="45%" stopColor="#1b6b53" />
              <stop offset="100%" stopColor="#7644e1" />
            </linearGradient>
          </defs>
          <circle
            cx="48"
            cy="48"
            r="46.5"
            stroke="url(#pageLoaderArc)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="120 300"
          />
        </svg>

        {/* Center Nexmool Emblem Badge */}
        <div
          className="relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center border p-3"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            boxShadow: '0 10px 30px -10px rgba(8, 56, 40, 0.16), 0 4px 12px -4px rgba(118, 68, 225, 0.10)',
          }}
        >
          <MarkLogo
            variant="auto"
            alt="Nexmool Logo"
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* Brand Wordmark + Single Silky Wave Progress Bar */}
      <div className="flex flex-col items-center gap-3.5">
        <div className="flex flex-col items-center gap-1">
          <span className="font-display font-bold text-xl tracking-[0.16em] text-[#083828] dark:text-[#f6ead5] leading-none">
            NEXMOOL ERP
          </span>
          <span className="text-[11px] font-medium tracking-wide text-[var(--color-text-muted)]">
            Powered by Nexmool
          </span>
        </div>

        {/* Sleek Dual-Tone Wave Sweep Bar */}
        <div
          className="w-48 h-1 rounded-full overflow-hidden relative mt-1"
          style={{ backgroundColor: 'var(--color-surface-3, var(--color-border))' }}
        >
          <div
            className="absolute inset-y-0 left-0 w-1/2 rounded-full"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, #1b6b53 40%, #7644e1 85%, transparent 100%)',
              animation: 'loader-sweep 1.5s cubic-bezier(0.65, 0, 0.35, 1) infinite',
            }}
          />
        </div>

        <span
          className="text-[10px] font-semibold tracking-[0.22em] uppercase"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {cleanMessage}
        </span>
      </div>

      <style>{`
        @keyframes loader-wave {
          0%, 100% { transform: scaleY(0.35); opacity: 0.45; }
          50%      { transform: scaleY(1); opacity: 1; }
        }
        @keyframes loader-spin {
          from { transform: rotate(-90deg); }
          to   { transform: rotate(270deg); }
        }
        @keyframes loader-spin-reverse {
          from { transform: rotate(360deg); }
          to   { transform: rotate(0deg); }
        }
        @keyframes loader-breathe {
          0%, 100% { transform: scale(0.92); opacity: 0.65; }
          50%      { transform: scale(1.12); opacity: 1; }
        }
        @keyframes loader-badge-float {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.035); }
        }
        @keyframes loader-dot-pulse {
          0%, 80%, 100% { opacity: 0.25; transform: scale(0.8); }
          40%           { opacity: 1; transform: scale(1.25); }
        }
        @keyframes loader-sweep {
          0%   { transform: translateX(-110%); }
          100% { transform: translateX(350%); }
        }
      `}</style>
    </div>
  );
}

// ── Inline Button Spinner ───────────────────────────────────────────────────
export function ButtonSpinner({ size = 16, className = '' }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      width={size}
      height={size}
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export const DetailsSkeleton = () => <div className='animate-pulse h-4 bg-zinc-200 dark:bg-[#1D212C] rounded w-full'></div>;

export default function SkeletonLoader() {
  return <PageLoader />;
}
