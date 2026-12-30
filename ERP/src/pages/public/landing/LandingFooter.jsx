import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowUp, ShieldCheck, Layers, Building2 } from 'lucide-react';
import MarkLogo from '../../../components/common/MarkLogo';
import { scrollToSection } from './landingData';

const MODULE_LINKS = [
  { label: 'Sales & CRM', moduleId: 'crm' },
  { label: 'Finance, GST & Reports', moduleId: 'finance' },
  { label: 'Procure-to-Pay (PO/GRN)', moduleId: 'purchase' },
  { label: 'Inventory & Manufacturing', moduleId: 'manufacturing' },
  { label: 'HR, Payroll & Team Chat', moduleId: 'hr' },
];

const GOVERNANCE_LINKS = [
  { label: 'Approval Workflows', sectionId: 'workflows' },
  { label: 'Multi-Company Hierarchy', sectionId: 'security' },
  { label: 'Tenant Data Isolation', sectionId: 'security' },
  { label: 'ROI Savings Calculator', sectionId: 'roi-calculator' },
  { label: 'Industry Workflows', sectionId: 'industries' },
];

export default function LandingFooter({ onOpenSignIn, onSelectModule }) {
  const handleNavClick = (e, targetId, moduleId = null) => {
    if (moduleId && typeof onSelectModule === 'function') {
      onSelectModule(moduleId);
    }
    scrollToSection(e, targetId);
  };

  return (
    <footer className="border-t border-[#CBD3DC] dark:border-[#343A43] bg-[#E2E7EC] dark:bg-[#17191D] pt-12 pb-10 text-xs text-[#475768] dark:text-[#8B9BB4] transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Architectural Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 mb-10 border-b border-[#CBD3DC] dark:border-[#343A43]">
          <div className="flex items-center gap-3 group">
            <Link to="/" className="shrink-0">
              <MarkLogo
                variant="auto"
                alt="Nexmool Logo"
                className="h-5 sm:h-6 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
              />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex flex-col leading-none">
                <Link
                  to="/"
                  className="font-display font-bold text-lg sm:text-xl text-[#083828] dark:text-[#f6ead5] tracking-wider leading-none"
                >
                  NEXMOOL ERP
                </Link>
                <span className="mt-1 text-[10px] font-medium tracking-wide text-[#6D7E8F] dark:text-[#8B9BB4] leading-none">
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
              <span className="h-4 w-px bg-[#CBD3DC] dark:bg-[#343A43]" />
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#6D7E8F] dark:text-[#8B9BB4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34B68A]" />
                <span>v2.4 Enterprise Cloud</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenSignIn && (
              <button
                type="button"
                onClick={onOpenSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#E5E7EB] hover:bg-[#D8DFE6] dark:hover:bg-[#292E35] text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Organization Portal</span>
              </button>
            )}
            <Link
              to="/try-free"
              className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-[#344454] dark:bg-[#34B68A] hover:bg-[#283542] dark:hover:bg-[#2CA17A] text-white dark:text-[#17191D] text-xs font-bold tracking-tight transition-colors shadow-xs group"
            >
              <span>Start 30-Day Free Trial</span>
              <ArrowUpRight size={14} className="text-[#34B68A] dark:text-[#17191D] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Main 5-Column Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-[#CBD3DC] dark:border-[#343A43]">
          {/* Col 1-2: Platform Summary & Architecture Badges */}
          <div className="lg:col-span-2 space-y-4">
            <p className="text-xs sm:text-[13px] text-[#475768] dark:text-[#8B9BB4] max-w-md leading-relaxed">
              Unified multi-tenant cloud ERP connecting double-entry accounting, order-to-cash,
              procure-to-pay, multi-warehouse FIFO inventory, and statutory Indian GST compliance.
            </p>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] font-mono text-[10px] font-semibold text-[#344454] dark:text-[#E5E7EB]">
                <ShieldCheck size={12} className="text-[#34B68A]" />
                GSTR-1 / 2B / 3B Ready
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] font-mono text-[10px] font-semibold text-[#344454] dark:text-[#E5E7EB]">
                <Building2 size={12} className="text-[#34B68A]" />
                Multi-Tenant RBAC
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] font-mono text-[10px] font-semibold text-[#344454] dark:text-[#E5E7EB]">
                <Layers size={12} className="text-[#34B68A]" />
                11 Core Modules
              </span>
            </div>

            <div className="text-[11px] text-[#6D7E8F] dark:text-[#8B9BB4] font-mono pt-1">
              Designed &amp; Engineered in India &bull; ISO-Ready Architecture
            </div>
          </div>

          {/* Col 3: Platform Modules */}
          <div>
            <h4 className="flex items-center gap-1.5 font-bold text-[#344454] dark:text-[#E5E7EB] text-[11px] uppercase tracking-wider mb-3.5">
              <span className="font-mono text-[#34B68A]">01</span>
              <span>Platform Modules</span>
            </h4>
            <ul className="space-y-2.5">
              {MODULE_LINKS.map((item) => (
                <li key={item.moduleId}>
                  <a
                    href="#modules"
                    onClick={(e) => handleNavClick(e, 'modules', item.moduleId)}
                    className="group inline-flex items-center gap-1 hover:text-[#344454] dark:hover:text-[#34B68A] transition-colors cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight size={11} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-[#34B68A] transition-colors" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Governance & Tools */}
          <div>
            <h4 className="flex items-center gap-1.5 font-bold text-[#344454] dark:text-[#E5E7EB] text-[11px] uppercase tracking-wider mb-3.5">
              <span className="font-mono text-[#34B68A]">02</span>
              <span>Governance &amp; Tools</span>
            </h4>
            <ul className="space-y-2.5">
              {GOVERNANCE_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={`#${item.sectionId}`}
                    onClick={(e) => handleNavClick(e, item.sectionId)}
                    className="group inline-flex items-center gap-1 hover:text-[#344454] dark:hover:text-[#34B68A] transition-colors cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight size={11} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-[#34B68A] transition-colors" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 5: Access & Evaluation */}
          <div>
            <h4 className="flex items-center gap-1.5 font-bold text-[#344454] dark:text-[#E5E7EB] text-[11px] uppercase tracking-wider mb-3.5">
              <span className="font-mono text-[#34B68A]">03</span>
              <span>Access &amp; Evaluation</span>
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link to="/try-free" className="inline-flex items-center gap-1 font-semibold text-[#344454] dark:text-[#34B68A] hover:underline">
                  <span>Start 30-Day Free Trial</span>
                  <ArrowUpRight size={11} />
                </Link>
              </li>
              <li>
                <a href="#pricing" onClick={(e) => handleNavClick(e, 'pricing')} className="hover:text-[#344454] dark:hover:text-[#34B68A] transition-colors cursor-pointer">
                  SaaS Pricing Plans
                </a>
              </li>
              {onOpenSignIn ? (
                <li>
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="hover:text-[#344454] dark:hover:text-[#34B68A] transition-colors text-left cursor-pointer"
                  >
                    Organization Portal Login
                  </button>
                </li>
              ) : (
                <li>
                  <Link to="/" className="hover:text-[#344454] dark:hover:text-[#34B68A] transition-colors">
                    Sign In
                  </Link>
                </li>
              )}
              <li>
                <Link to="/admin-login" className="hover:text-[#344454] dark:hover:text-[#34B68A] transition-colors">
                  Super Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright, Stack & Back-to-Top */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <div className="text-[#475768] dark:text-[#8B9BB4] text-center sm:text-left">
            &copy; {new Date().getFullYear()} Nexmool ERP Enterprise Platform. All rights reserved.
            <span className="mx-2 text-[#CBD3DC] dark:text-[#343A43]">&middot;</span>
            Powered by{' '}
            <a
              href="https://nexmool.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#344454] dark:text-[#E5E7EB] hover:text-[#34B68A] dark:hover:text-[#34B68A] hover:underline transition-colors"
            >
              Nexmool
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[#475768] dark:text-[#8B9BB4]">
            <span className="font-mono">PostgreSQL 16 &bull; Spring Boot 3 &bull; React 18</span>
            <span className="hidden sm:inline text-[#CBD3DC] dark:text-[#343A43]">|</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#344454] dark:text-[#34B68A]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34B68A]" />
              Production Live
            </span>
            <a
              href="#overview"
              onClick={(e) => handleNavClick(e, 'overview')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#E5E7EB] hover:border-[#34B68A] transition-colors font-semibold cursor-pointer"
            >
              <span>Top</span>
              <ArrowUp size={11} className="text-[#34B68A]" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
