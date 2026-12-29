import React from 'react';
import { Link } from 'react-router-dom';
import { BUSINESS_BENEFITS } from './landingData';
import HorizontalCardRail from './HorizontalCardRail';
import {
  Building2,
  ShieldCheck,
  Banknote,
  Box,
  GitBranch,
  FileSpreadsheet,
  Users2,
  Cloud,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const BENEFIT_ICONS = [
  Building2,
  ShieldCheck,
  Banknote,
  Box,
  GitBranch,
  FileSpreadsheet,
  Users2,
  Cloud
];

export default function LandingFeatures() {
  return (
    <section
      id="features"
      className="scroll-mt-24 py-16 sm:py-24 bg-[#ECEFF2] dark:bg-[#17191D] border-t border-[#CBD3DC] dark:border-[#343A43] transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Pinned Section Header + 8-Feature Horizontal Scroll Rail */}
        <HorizontalCardRail
          ariaLabel="Core Architecture Benefits"
          scrollAmount={330}
          stickyTopClass="top-20 sm:top-24"
          header={
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8DFE6] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#34B68A] text-[11px] font-bold uppercase tracking-wider mb-3">
                  Core Architecture Benefits
                </span>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#344454] dark:text-white tracking-tight">
                  Engineered for Modern Enterprise Scale
                </h2>
                <p className="text-xs sm:text-sm text-[#475768] dark:text-[#8B9BB4] mt-2 leading-relaxed">
                  Eliminate fragile third-party connectors and manual reconciliations. Nexmool ERP delivers instant financial consensus across all business branches.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-xs font-mono font-bold text-[#344454] dark:text-[#34B68A] shrink-0 self-start lg:self-auto">
                <span>8 Core Advantages • All Included</span>
              </div>
            </div>
          }
          footer={
            <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 text-xs font-semibold text-[#344454] dark:text-[#D8DFE6]">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#34B68A] dark:text-[#34B68A]" />
                  Zero Third-Party Connectors
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#34B68A] dark:text-[#34B68A]" />
                  100% Real-Time GL Sync
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#34B68A] dark:text-[#34B68A]" />
                  Multi-Tenant Isolation
                </span>
              </div>
              <Link
                to="/try-free"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#344454] dark:bg-[#34B68A] text-white dark:text-[#17191D] text-xs font-bold hover:bg-[#475768] dark:hover:bg-[#34B68A] transition-colors shrink-0 group"
              >
                <span>Start Free Trial</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          }
        >
            {BUSINESS_BENEFITS.map((benefit, i) => {
              const Icon = BENEFIT_ICONS[i % BENEFIT_ICONS.length];
              return (
                <div
                  key={i}
                  className="w-[280px] sm:w-[310px] shrink-0 snap-start group p-6 rounded-2xl border border-[#CBD3DC] dark:border-[#343A43] bg-[#F6F8FA] dark:bg-[#22262C] hover:bg-[#FFFFFF] dark:hover:bg-[#292E35] hover:border-[#8B9BB4] dark:hover:border-[#34B68A]/60 transition-colors duration-150 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-[#344454] dark:bg-[#292E35] text-white dark:text-[#34B68A] border dark:border-[#343A43] flex items-center justify-center font-bold text-xs mb-4">
                      <Icon size={20} />
                    </div>
                    <h3 className="text-base font-bold text-[#344454] dark:text-[#E5E7EB] mb-2 group-hover:text-[#283542] dark:group-hover:text-white transition-colors">
                      {benefit.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475768] dark:text-[#8B9BB4] leading-relaxed">
                      {benefit.desc}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#CBD3DC] dark:border-[#343A43] flex items-center justify-between text-[11px] font-mono text-[#6D7E8F] dark:text-[#8B9BB4]">
                    <span>Advantage #{i + 1}</span>
                    <span className="text-[#344454] dark:text-[#34B68A] font-semibold">Included</span>
                  </div>
                </div>
              );
            })}
          </HorizontalCardRail>
      </div>
    </section>
  );
}
