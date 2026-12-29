import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, FileText, Trash2, ArrowRight } from 'lucide-react';

const LEGAL_LINKS = [
  { to: '/privacy-policy', label: 'Privacy Policy', icon: ShieldCheck },
  { to: '/terms-of-service', label: 'Terms of Service', icon: FileText },
  { to: '/data-deletion', label: 'Data Deletion', icon: Trash2 },
];

/**
 * Shared public layout for Meta App Review legal & compliance pages.
 */
export default function PublicLegalLayout({ title, subtitle, lastUpdated = 'December 2026', children }) {
  const location = useLocation();
  const normalizedPath = (location.pathname || '').replace(/^(\/erp)+/i, '') || '/';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-white font-bold text-sm flex items-center justify-center shrink-0">
              M2
            </div>
            <div className="truncate">
              <span className="font-bold text-slate-900 text-sm sm:text-base">Nexmool CRM</span>
              <span className="hidden sm:inline text-xs text-slate-500 ml-2">cloudERP Legal &amp; Compliance</span>
            </div>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2">
            {LEGAL_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = normalizedPath === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 hidden sm:block" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <a
              href="https://www.mark2.in/erp/login"
              className="ml-1 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold transition-colors"
            >
              <span>Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <article className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-10 space-y-6">
          <div className="border-b border-slate-200 pb-5 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
              Nexmool CRM / cloudERP • Last Updated: {lastUpdated}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{title}</h1>
            {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-slate-700">{children}</div>
        </article>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-semibold text-slate-700">
              Nexmool (operated by Mohit Kumar) • Patna, Bihar 800008, India
            </p>
            <p>
              Product: <a href="https://www.mark2.in" className="text-[var(--color-primary)] hover:underline">https://www.mark2.in</a>
              {' • '}
              Contact &amp; DPO: <a href="mailto:harshokallo@gmail.com" className="text-[var(--color-primary)] hover:underline">harshokallo@gmail.com</a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {LEGAL_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="hover:text-slate-900 hover:underline">
                {item.label}
              </Link>
            ))}
            <a href="https://www.mark2.in/erp/login" className="text-[var(--color-primary)] font-medium hover:underline">
              ERP Login
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
