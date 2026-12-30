import React, { useEffect } from 'react'
import { Outlet, Link } from 'react-router-dom'
import { X, AlertCircle, CheckCircle, Info, AlertTriangle, ArrowRight } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { removeAlert } from '../features/notifications/notificationSlice'
import MarkLogo from '../components/common/MarkLogo'
import ThemeToggle from '../components/common/ThemeToggle'

// Single Toast Alert Item
export function ToastAlert({ alert, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose()
    }, 5000)
    return () => clearTimeout(timer)
  }, [alert.id, onClose])

  let icon = <Info className="text-primary-500" size={18} />
  let bgColor = 'bg-white/80 dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-700'
  let textColor = 'text-zinc-800 dark:text-zinc-100'

  if (alert.type === 'success') {
    icon = <CheckCircle className="text-emerald-500" size={18} />
    bgColor = 'bg-white/80 dark:bg-zinc-900/80 border-emerald-200/60 dark:border-emerald-800/60'
    textColor = 'text-zinc-800 dark:text-zinc-100'
  } else if (alert.type === 'error') {
    icon = <AlertCircle className="text-rose-500" size={18} />
    bgColor = 'bg-white/80 dark:bg-zinc-900/80 border-rose-200/60 dark:border-rose-800/60'
    textColor = 'text-zinc-800 dark:text-zinc-100'
  } else if (alert.type === 'warning') {
    icon = <AlertTriangle className="text-amber-500" size={18} />
    bgColor = 'bg-white/80 dark:bg-zinc-900/80 border-amber-200/60 dark:border-amber-800/60'
    textColor = 'text-zinc-800 dark:text-zinc-100'
  }

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-xl border shadow-sm shadow-slate-200/50 dark:shadow-none animate-slide-up ${bgColor} ${textColor} transition-colors duration-300`}
    >
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div className="flex-grow text-xs font-medium leading-relaxed">{alert.message}</div>
      <button
        onClick={onClose}
        className="flex-shrink-0 ml-auto text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
      >
        <X size={16} />
      </button>
    </div>
  )
}

// Toast/Alert list container
export function ToastNotification() {
  const alerts = useAppSelector((state) => state.notification.alerts)
  const dispatch = useAppDispatch()

  return (
    <div className="fixed top-4 right-4 z-[99999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {alerts.map((alert) => (
        <div key={alert.id} className="pointer-events-auto">
          <ToastAlert
            alert={alert}
            onClose={() => dispatch(removeAlert(alert.id))}
          />
        </div>
      ))}
    </div>
  )
}

export default function AuthLayout() {
  return (
    <div className="min-h-screen w-screen flex font-sans overflow-x-clip selection:bg-[#34B68A]/20 selection:text-[#344454] dark:selection:text-white bg-[#ECEFF2] dark:bg-[#17191D] text-[#344454] dark:text-[#E5E7EB] transition-colors duration-300">

      {/* ── Left Side: Calm, Easy-to-Understand Guide Panel (Hidden on Mobile) ── */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[45%] relative bg-[#F6F8FA] dark:bg-[#1C1F24] text-[#344454] dark:text-[#E5E7EB] flex-col justify-between p-10 xl:p-14 border-r border-[#CBD3DC] dark:border-[#2E343D] transition-colors duration-300">
        {/* Top Brand Lockup */}
        <div className="flex items-center gap-3 w-fit group">
          <Link to="/" className="shrink-0">
            <MarkLogo variant="auto" className="h-7 w-auto object-contain object-left" />
          </Link>
          <div className="leading-none">
            <Link
              to="/"
              className="font-display font-bold text-lg tracking-wider text-[#083828] dark:text-[#f6ead5] block leading-none"
            >
              NEXMOOL ERP
            </Link>
            <span className="mt-1 block text-[10px] font-medium tracking-wide text-[#475768] dark:text-[#9CA3AF]">
              Powered by{' '}
              <a
                href="https://nexmool.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#083828] dark:hover:text-[#f6ead5] hover:underline transition-colors"
              >
                Nexmool
              </a>
            </span>
          </div>
        </div>

        {/* Middle: Clear, Plain-English Orientation */}
        <div className="max-w-md my-auto py-8 space-y-7">
          <div className="space-y-3">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#2D9F78] dark:text-[#34B68A]">
              Workspace Access
            </span>
            <h1 className="text-3xl xl:text-4xl font-display font-bold leading-snug tracking-tight text-[#344454] dark:text-[#F3F4F6]">
              Sign in to your Nexmool ERP workspace
            </h1>
            <p className="text-sm text-[#475768] dark:text-[#9CA3AF] leading-relaxed">
              Manage your company&apos;s accounting, GST filings, sales, inventory, and team operations from one clean dashboard.
            </p>
          </div>

          <div className="space-y-4 pt-2 border-t border-[#CBD3DC] dark:border-[#2E343D]">
            <div className="flex items-start gap-3.5 pt-2">
              <span className="w-7 h-7 rounded-full bg-[#E2E7EC] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-xs font-bold text-[#344454] dark:text-[#34B68A] flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#344454] dark:text-[#E5E7EB]">Organization Owners</h3>
                <p className="text-xs text-[#475768] dark:text-[#9CA3AF] leading-relaxed mt-0.5">
                  Manage your subscription, add sister companies, and control team permissions.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="w-7 h-7 rounded-full bg-[#E2E7EC] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-xs font-bold text-[#344454] dark:text-[#34B68A] flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#344454] dark:text-[#E5E7EB]">Company Team Members</h3>
                <p className="text-xs text-[#475768] dark:text-[#9CA3AF] leading-relaxed mt-0.5">
                  Sign in with the username and password shared by your company admin.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="w-7 h-7 rounded-full bg-[#E2E7EC] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-xs font-bold text-[#344454] dark:text-[#34B68A] flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#344454] dark:text-[#E5E7EB]">Separate &amp; Secure Books</h3>
                <p className="text-xs text-[#475768] dark:text-[#9CA3AF] leading-relaxed mt-0.5">
                  Every company keeps its own GSTIN, ledgers, and role-based access rules.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="flex items-center justify-between text-xs text-[#475768] dark:text-[#9CA3AF] pt-5 border-t border-[#CBD3DC] dark:border-[#2E343D]">
          <span>
            &copy; {new Date().getFullYear()} Nexmool ERP &middot; Powered by{' '}
            <a
              href="https://nexmool.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#344454] dark:text-[#E5E7EB] hover:text-[#34B68A] hover:underline transition-colors"
            >
              Nexmool
            </a>
          </span>
          <Link
            to="/try-free"
            className="inline-flex items-center gap-1 font-semibold text-[#344454] dark:text-[#34B68A] hover:underline"
          >
            <span>Start 30-day free trial</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* ── Right Side: Auth Form Canvas ── */}
      <div className="flex-1 flex flex-col relative overflow-y-auto w-full lg:w-[56%] xl:w-[55%] bg-[#ECEFF2] dark:bg-[#17191D] transition-colors duration-300">
        {/* Top-Right Theme Toggle */}
        <div className="absolute top-5 right-5 z-30">
          <ThemeToggle />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 lg:p-12 w-full min-h-full">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-6 flex items-center gap-2.5">
            <Link to="/" className="shrink-0">
              <MarkLogo variant="auto" className="h-6 w-auto object-contain" />
            </Link>
            <div className="leading-none">
              <Link
                to="/"
                className="font-display font-bold text-lg tracking-wider text-[#083828] dark:text-[#f6ead5] block leading-none"
              >
                NEXMOOL ERP
              </Link>
              <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-[#475768] dark:text-[#9CA3AF]">
                Powered by{' '}
                <a
                  href="https://nexmool.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#083828] dark:hover:text-[#f6ead5] hover:underline transition-colors"
                >
                  Nexmool
                </a>
              </span>
            </div>
          </div>

          <div className="w-full flex justify-center mx-auto">
            <Outlet />
          </div>

          <p className="lg:hidden mt-10 text-xs text-[#475768] dark:text-[#9CA3AF] text-center px-4">
            &copy; {new Date().getFullYear()} Nexmool ERP &middot; Powered by{' '}
            <a
              href="https://nexmool.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#344454] dark:text-[#E5E7EB] hover:text-[#34B68A] hover:underline transition-colors"
            >
              Nexmool
            </a>{' '}
            &bull;{' '}
            <Link to="/try-free" className="font-semibold text-[#344454] dark:text-[#34B68A] hover:underline">
              Start free trial
            </Link>
          </p>
        </div>
      </div>

      <ToastNotification />
    </div>
  )
}
