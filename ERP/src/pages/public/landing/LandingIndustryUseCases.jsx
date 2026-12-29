import React, { useState } from 'react';
import { INDUSTRY_USE_CASES, REAL_INTEGRATIONS, scrollToSection } from './landingData';
import { CheckCircle2, Cpu, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import RevealOnScroll from './RevealOnScroll';

const INDUSTRY_TARGET_MAP = {
  distribution: { section: 'modules', moduleId: 'sales', label: 'Explore Sales & Inventory' },
  manufacturing: { section: 'modules', moduleId: 'manufacturing', label: 'Explore Manufacturing' },
  holding: { section: 'security', moduleId: 'admin', label: 'Explore Multi-Company' },
};

/**
 * Industry-Specific Capabilities & Verified Integrations
 * Highlights tangible operational workflows for trading, manufacturing, and holding companies
 * without making fictional claims or inventing non-existent features.
 */
export default function LandingIndustryUseCases({ onSelectModule }) {
  const [selectedIndustry, setSelectedIndustry] = useState(0);

  const activeCase = INDUSTRY_USE_CASES[selectedIndustry] || INDUSTRY_USE_CASES[0];
  const ActiveIcon = activeCase.icon;

  return (
    <section
      id="industries"
      className="scroll-mt-24 py-20 sm:py-28 bg-[#ECEFF2] dark:bg-[#17191D] border-t border-[#CBD3DC] dark:border-[#343A43] relative transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8DFE6] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#34B68A] text-xs font-bold uppercase tracking-wider mb-3">
            <Cpu size={13} className="text-[#344454] dark:text-[#34B68A]" />
            <span>Targeted Industry Workflows</span>
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#344454] dark:text-white tracking-tight">
            Built for High-Growth Indian & Global Enterprises
          </h2>
          <p className="text-sm sm:text-base text-[#475768] dark:text-[#8B9BB4] mt-4 leading-relaxed">
            Whether managing multi-state distribution centers, factory procurement, or conglomerate holding structures,
            Nexmool ERP delivers pre-configured operational workflows.
          </p>
        </div>

        {/* Industry Switcher Dock */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-2xl bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] shadow-sm">
            {INDUSTRY_USE_CASES.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = selectedIndustry === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIndustry(idx)}
                  className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                    isSelected
                      ? 'bg-[#344454] dark:bg-[#34B68A] text-white dark:text-[#17191D] shadow-md font-bold'
                      : 'text-[#475768] dark:text-[#8B9BB4] hover:bg-[#FFFFFF] dark:hover:bg-[#292E35] hover:text-[#344454] dark:hover:text-white'
                  }`}
                >
                  <Icon size={16} className={isSelected ? 'text-[#34B68A] dark:text-[#17191D]' : 'text-[#6D7E8F] dark:text-[#8B9BB4]'} />
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Industry Bento Showcase */}
        <RevealOnScroll>
        <div className="bg-[#F6F8FA] dark:bg-[#22262C] rounded-2xl border border-[#CBD3DC] dark:border-[#343A43] p-6 sm:p-8 lg:p-10 shadow-lg dark:shadow-none max-w-6xl mx-auto mb-16">
          <div key={activeCase.id} className="animate-live-ticker grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: Overview, Capabilities & Module Links */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#CBD3DC] dark:border-[#343A43]">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#D8DFE6] dark:bg-[#292E35] text-[#344454] dark:text-[#34B68A] flex items-center justify-center shrink-0 border border-[#8B9BB4]/40 dark:border-[#343A43]">
                      <ActiveIcon size={24} />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#34B68A] font-mono">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#34B68A]" />
                        {activeCase.badge}
                      </span>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#344454] dark:text-[#E5E7EB]">
                        {activeCase.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#475768] dark:text-[#8B9BB4] mt-5 mb-6 leading-relaxed">
                  {activeCase.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeCase.bulletPoints.map((bullet, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FFFFFF] dark:bg-[#292E35] border border-[#CBD3DC] dark:border-[#343A43] hover:border-[#8B9BB4] dark:hover:border-[#34B68A]/50 transition-colors text-xs text-[#344454] dark:text-[#E5E7EB]"
                    >
                      <CheckCircle2 size={16} className="text-[#34B68A] shrink-0 mt-0.5" />
                      <span className="leading-snug">{bullet}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Connected Modules & Primary CTA */}
              <div className="mt-6 pt-5 border-t border-[#CBD3DC] dark:border-[#343A43] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D7E8F] dark:text-[#8B9BB4] mr-1">
                    Modules:
                  </span>
                  {(activeCase.connectedModules || []).map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={(e) => {
                        if (typeof onSelectModule === 'function') {
                          onSelectModule(mod.id);
                        }
                        scrollToSection(e, mod.id === 'admin' ? 'security' : 'modules');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#E2E7EC] dark:bg-[#292E35] hover:bg-[#D8DFE6] dark:hover:bg-[#343A43] border border-[#CBD3DC] dark:border-[#343A43] text-[11px] font-semibold text-[#344454] dark:text-[#E5E7EB] transition-colors cursor-pointer"
                    >
                      {mod.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      const target = INDUSTRY_TARGET_MAP[activeCase.id] || { section: 'modules', moduleId: 'sales' };
                      if (target.moduleId && typeof onSelectModule === 'function') {
                        onSelectModule(target.moduleId);
                      }
                      scrollToSection(e, target.section);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E2E7EC] dark:bg-[#292E35] text-[#344454] dark:text-[#34B68A] border border-[#CBD3DC] dark:border-[#343A43] text-xs font-semibold hover:bg-[#D8DFE6] dark:hover:bg-[#343A43] transition-colors cursor-pointer"
                  >
                    <span>{(INDUSTRY_TARGET_MAP[activeCase.id] || {}).label || 'Explore Module'}</span>
                  </button>
                  <Link
                    to="/try-free"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#344454] dark:bg-[#34B68A] text-white dark:text-[#17191D] text-xs font-bold hover:bg-[#475768] dark:hover:bg-[#2da37b] transition-colors shadow-xs"
                  >
                    <span>Explore in Trial</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column: Live Operational Blueprint */}
            <div className="lg:col-span-5 bg-[#ECEFF2] dark:bg-[#17191D] rounded-2xl border border-[#CBD3DC] dark:border-[#343A43] p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6D7E8F] dark:text-[#8B9BB4]">
                    Operational Blueprint
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#34B68A]/10 text-[#34B68A] text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34B68A] animate-pulse" />
                    End-to-End Flow
                  </span>
                </div>

                <div className="space-y-3 relative">
                  {(activeCase.flowSteps || []).map((stepItem, idx) => (
                    <div
                      key={stepItem.step}
                      className="relative flex items-start gap-3 p-3.5 rounded-xl bg-[#FFFFFF] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43]"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#344454] dark:bg-[#292E35] text-white dark:text-[#34B68A] border border-transparent dark:border-[#343A43] text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                        {stepItem.step}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#344454] dark:text-[#E5E7EB]">
                          {stepItem.title}
                        </div>
                        <div className="text-[11px] text-[#475768] dark:text-[#8B9BB4] mt-0.5 leading-snug">
                          {stepItem.detail}
                        </div>
                      </div>
                      {idx < (activeCase.flowSteps || []).length - 1 && (
                        <div className="hidden sm:block absolute left-[26px] -bottom-3 w-px h-3 bg-[#CBD3DC] dark:bg-[#343A43]" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Architecture Signals */}
              <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-[#CBD3DC] dark:border-[#343A43]">
                {(activeCase.signals || []).map((sig) => (
                  <div
                    key={sig.label}
                    className="p-2.5 rounded-xl bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-center"
                  >
                    <div className="text-[10px] font-semibold text-[#6D7E8F] dark:text-[#8B9BB4] uppercase tracking-wider">
                      {sig.label}
                    </div>
                    <div className="text-xs font-bold text-[#344454] dark:text-[#34B68A] mt-0.5">
                      {sig.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        </RevealOnScroll>

        {/* Verified Integrations Banner */}
        <div className="border-t border-[#CBD3DC] dark:border-[#343A43] pt-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[11px] font-bold text-[#6D7E8F] dark:text-[#8B9BB4] uppercase tracking-wider block mb-1">
              Architecture & Integrations
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-[#344454] dark:text-white">
              Verified Platform Integrations
            </h3>
            <p className="text-xs sm:text-sm text-[#475768] dark:text-[#8B9BB4] mt-2">
              Every integration advertised is backed by concrete backend services and statutory data compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {REAL_INTEGRATIONS.map((int, i) => {
              const Icon = int.icon;
              return (
                <div key={i} className="p-5 rounded-xl bg-[#F6F8FA] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] hover:border-[#8B9BB4] dark:hover:border-[#34B68A]/60 transition-colors duration-150 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-9 h-9 rounded-xl bg-[#344454] dark:bg-[#292E35] text-white dark:text-[#34B68A] border dark:border-[#343A43] flex items-center justify-center">
                        <Icon size={18} />
                      </div>
                      <span className="text-[10px] font-mono font-semibold text-[#6D7E8F] dark:text-[#8B9BB4] bg-[#E2E7EC] dark:bg-[#292E35] px-2 py-0.5 rounded border dark:border-[#343A43]">
                        {int.category}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#344454] dark:text-[#E5E7EB] mb-1.5">{int.name}</h4>
                    <p className="text-xs text-[#475768] dark:text-[#8B9BB4] leading-relaxed">{int.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#CBD3DC] dark:border-[#343A43] text-[10px] text-[#344454] dark:text-[#34B68A] font-bold flex items-center gap-1">
                    <CheckCircle2 size={12} className="text-[#34B68A] dark:text-[#34B68A]" />
                    <span>Production Verified</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
