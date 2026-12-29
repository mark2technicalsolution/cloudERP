import React from 'react';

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
      <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
        {/* Soft Ambient Halo (Theme Primary) */}
        <div
          className="absolute inset-0 rounded-full blur-xl pointer-events-none"
          style={{
            backgroundColor: 'var(--color-primary-light)',
            animation: 'loader-breathe 2.2s ease-in-out infinite',
          }}
        />

        {/* Subtle Static Track */}
        <div
          className="absolute inset-0 rounded-full border-2"
          style={{ borderColor: 'var(--color-border)' }}
        />

        {/* Outer Gradient Arc Ring */}
        <svg
          className="absolute inset-0 w-20 h-20 -rotate-90"
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ animation: 'loader-spin 1.15s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="pageLoaderArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style={{ stopColor: 'var(--color-primary-hover)' }} />
              <stop offset="55%" style={{ stopColor: 'var(--color-primary)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <circle
            cx="40"
            cy="40"
            r="38"
            stroke="url(#pageLoaderArc)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="150 240"
          />
        </svg>

        {/* Inner Counter-Rotating Hairline Arc */}
        <svg
          className="absolute inset-1.5 w-[68px] h-[68px]"
          viewBox="0 0 68 68"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ animation: 'loader-spin-reverse 2.4s linear infinite' }}
          aria-hidden="true"
        >
          <circle
            cx="34"
            cy="34"
            r="32"
            style={{ stroke: 'var(--color-primary)', opacity: 0.35 }}
            strokeWidth="1"
            strokeLinecap="round"
            strokeDasharray="36 165"
          />
        </svg>

        {/* Center Logo Badge */}
        <div
          className="relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center border"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            boxShadow: '0 8px 24px var(--color-primary-light)',
            animation: 'loader-badge-float 2.6s ease-in-out infinite',
          }}
        >
          <svg
            className="w-7 h-7"
            viewBox="180 80 840 600"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="pageLoaderM2Primary" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" style={{ stopColor: 'var(--color-primary-hover)' }} />
                <stop offset="100%" style={{ stopColor: 'var(--color-primary)' }} />
              </linearGradient>
              <linearGradient id="pageLoaderM2Deep" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0.72 }} />
                <stop offset="100%" style={{ stopColor: 'var(--color-primary-hover)', stopOpacity: 0.95 }} />
              </linearGradient>
            </defs>
            <g>
              <path d="M245 300 L455 465 L365 555 L245 462 Z" fill="url(#pageLoaderM2Deep)" />
              <path d="M245 300 L365 392 L365 555 L245 640 Z" fill="url(#pageLoaderM2Primary)" />
              <path
                d="M365 392 L455 465 L690 250 Q735 210 800 205 L800 300 Q750 310 710 350 L500 555 Q470 585 440 560 L365 500 Z"
                fill="url(#pageLoaderM2Primary)"
              />
              <path
                d="M800 300 Q850 250 915 275 Q965 295 965 350 Q965 405 915 435 L760 525 L965 525 L965 620 L675 620 Q645 620 645 590 Q645 565 675 545 L875 425 Q900 410 900 380 Q900 355 870 350 L800 350 Z"
                fill="url(#pageLoaderM2Primary)"
              />
              <path d="M365 500 L455 570 L455 660 L365 600 Z" fill="url(#pageLoaderM2Deep)" />
              <rect x="810" y="165" width="30" height="30" rx="5" style={{ fill: 'var(--color-primary)', opacity: 0.7 }} />
              <rect x="850" y="125" width="22" height="22" rx="4" style={{ fill: 'var(--color-primary)', opacity: 0.85 }} />
              <rect x="890" y="95" width="42" height="42" rx="7" style={{ fill: 'var(--color-primary)' }} />
              <rect x="855" y="175" width="18" height="18" rx="4" style={{ fill: 'var(--color-primary-hover)', opacity: 0.65 }} />
              <rect x="900" y="155" width="24" height="24" rx="4" style={{ fill: 'var(--color-primary-hover)', opacity: 0.9 }} />
            </g>
          </svg>
        </div>
      </div>

      {/* Refined Message & Indeterminate Progress Bar */}
      <div className="flex flex-col items-center gap-3">
        <div
          className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase font-sans"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <span>{cleanMessage}</span>
          <span className="inline-flex items-center gap-1 ml-0.5" aria-hidden="true">
            <span
              className="w-1 h-1 rounded-full"
              style={{
                backgroundColor: 'var(--color-primary)',
                animation: 'loader-dot-pulse 1.2s ease-in-out infinite 0s',
              }}
            />
            <span
              className="w-1 h-1 rounded-full"
              style={{
                backgroundColor: 'var(--color-primary)',
                animation: 'loader-dot-pulse 1.2s ease-in-out infinite 0.18s',
              }}
            />
            <span
              className="w-1 h-1 rounded-full"
              style={{
                backgroundColor: 'var(--color-primary-hover)',
                animation: 'loader-dot-pulse 1.2s ease-in-out infinite 0.36s',
              }}
            />
          </span>
        </div>

        {/* Sleek Shimmer Sweep Progress */}
        <div
          className="w-40 h-[3px] rounded-full overflow-hidden relative"
          style={{ backgroundColor: 'var(--color-surface-3, var(--color-border))' }}
        >
          <div
            className="absolute inset-y-0 left-0 w-2/5 rounded-full"
            style={{
              background: 'linear-gradient(90deg, transparent, var(--color-primary), var(--color-primary-hover))',
              animation: 'loader-sweep 1.45s cubic-bezier(0.65, 0, 0.35, 1) infinite',
            }}
          />
        </div>
      </div>

      <style>{`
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
