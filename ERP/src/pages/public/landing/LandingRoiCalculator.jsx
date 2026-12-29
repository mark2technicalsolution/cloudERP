import React, { useState, useId } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, ArrowRight, TrendingUp, Clock, Coins, ShieldCheck } from 'lucide-react';
import RevealOnScroll from './RevealOnScroll';

/**
 * Interactive Business ROI & Efficiency Calculator
 * Allows prospective buyers to calculate estimated time and financial savings
 * based on their monthly transaction volume, team size, and company entities.
 */
export default function LandingRoiCalculator() {
  const [invoicesCount, setInvoicesCount] = useState(350);
  const [teamSize, setTeamSize] = useState(6);
  const [companiesCount, setCompaniesCount] = useState(2);

  const invoiceSliderId = useId();
  const teamSliderId = useId();
  const companySliderId = useId();

  // Mathematical Model for Operational Savings:
  // 1. Time saved per invoice lifecycle (Quote -> SO -> Challan -> Invoice -> GL): ~18 mins = 0.3 hrs
  // 2. Month-end book close & GST reco saved per company: ~28 hrs/month
  const hoursSavedPerMonth = Math.round((invoicesCount * 0.3) + (companiesCount * 28));

  // Blended average professional rate (Accountant / Ops Specialist in India): ~₹450/hr
  const monthlyCostSaved = Math.round(hoursSavedPerMonth * 450);
  const annualCostSaved = monthlyCostSaved * 12;

  // Faster cash collection estimate (Days Sales Outstanding reduction): 9 to 14 days
  const dsoReductionDays = Math.min(14, Math.max(7, Math.round(7 + (companiesCount * 1.5))));

  // ROI vs Nexmool Pro Plan (₹2,999/mo = ₹35,988/yr)
  const annualErpCost = companiesCount <= 1 ? 11988 : (companiesCount <= 5 ? 35988 : 199990);
  const netRoiMultiplier = Math.max(4, Math.round(annualCostSaved / Math.max(annualErpCost, 1)));

  return (
    <section
      id="roi-calculator"
      className="scroll-mt-24 py-20 sm:py-28 bg-[#F6F8FA] dark:bg-[#17191D] border-t border-[#CBD3DC] dark:border-[#343A43] relative transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8DFE6] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#34B68A] text-xs font-bold uppercase tracking-wider mb-3">
            <Calculator size={13} className="text-[#344454] dark:text-[#34B68A]" />
            <span>Interactive Value Assessment</span>
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#344454] dark:text-white tracking-tight">
            Calculate Your Return on Investment
          </h2>
          <p className="text-sm sm:text-base text-[#475768] dark:text-[#8B9BB4] mt-4 leading-relaxed">
            Eliminate double data-entry, manual invoice reconciliations, and month-end closing chaos.
            See how much time and operational expenditure your business can reclaim with Nexmool ERP.
          </p>
        </div>

        {/* Calculator Main Box */}
        <RevealOnScroll>
        <div className="rounded-2xl bg-[#ECEFF2] dark:bg-[#1C1F24] border border-[#CBD3DC] dark:border-[#343A43] p-6 sm:p-10 shadow-lg dark:shadow-none max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* LEFT: Sliders Form with Quick Presets */}
            <div className="lg:col-span-7 space-y-5">
              {/* Quick Profile Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono font-semibold text-[#6D7E8F] dark:text-[#8B9BB4] mr-1">
                  Quick Presets:
                </span>
                {[
                  { label: 'Growing SME', invoices: 150, team: 4, companies: 1 },
                  { label: 'Mid-Market', invoices: 500, team: 10, companies: 3 },
                  { label: 'Multi-Entity Group', invoices: 1500, team: 24, companies: 6 },
                ].map((preset) => {
                  const isActive =
                    invoicesCount === preset.invoices &&
                    teamSize === preset.team &&
                    companiesCount === preset.companies;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setInvoicesCount(preset.invoices);
                        setTeamSize(preset.team);
                        setCompaniesCount(preset.companies);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#344454] dark:bg-[#34B68A] text-white dark:text-[#17191D] shadow-xs'
                          : 'bg-[#F6F8FA] dark:bg-[#292E35] text-[#475768] dark:text-[#8B9BB4] border border-[#CBD3DC] dark:border-[#343A43] hover:border-[#8B9BB4] dark:hover:border-[#34B68A]/50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              {/* Slider 1: Monthly Invoices */}
              <div className="bg-[#F6F8FA] dark:bg-[#292E35] p-5 rounded-2xl border border-[#CBD3DC] dark:border-[#343A43] shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor={invoiceSliderId} className="text-xs font-bold text-[#344454] dark:text-[#E5E7EB] cursor-pointer">
                    Monthly Invoices & Bills Processed
                  </label>
                  <span className="font-mono text-sm font-extrabold text-[#344454] dark:text-[#34B68A] bg-[#D8DFE6] dark:bg-[#292E35] px-2.5 py-0.5 rounded-lg border border-[#8B9BB4]/40 dark:border-[#34B68A]/40">
                    {invoicesCount.toLocaleString()} / mo
                  </span>
                </div>
                <input
                  id={invoiceSliderId}
                  type="range"
                  min="50"
                  max="2500"
                  step="50"
                  value={invoicesCount}
                  onChange={(e) => setInvoicesCount(Number(e.target.value))}
                  className="w-full h-2 bg-[#CBD3DC] dark:bg-[#343A43] rounded-lg appearance-none cursor-pointer accent-[#344454] dark:accent-[#34B68A]"
                  aria-label="Monthly Invoices and Bills"
                />
                <div className="flex justify-between text-[10px] text-[#6D7E8F] dark:text-[#8B9BB4] font-mono mt-1">
                  <span>50 invoices</span>
                  <span>1,200</span>
                  <span>2,500+ invoices</span>
                </div>
              </div>

              {/* Slider 2: Operations Team Size */}
              <div className="bg-[#F6F8FA] dark:bg-[#292E35] p-5 rounded-2xl border border-[#CBD3DC] dark:border-[#343A43] shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor={teamSliderId} className="text-xs font-bold text-[#344454] dark:text-[#E5E7EB] cursor-pointer">
                    Finance, Operations & Warehouse Staff
                  </label>
                  <span className="font-mono text-sm font-extrabold text-[#344454] dark:text-[#34B68A] bg-[#D8DFE6] dark:bg-[#292E35] px-2.5 py-0.5 rounded-lg border border-[#8B9BB4]/40 dark:border-[#34B68A]/40">
                    {teamSize} People
                  </span>
                </div>
                <input
                  id={teamSliderId}
                  type="range"
                  min="2"
                  max="40"
                  step="1"
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="w-full h-2 bg-[#CBD3DC] dark:bg-[#343A43] rounded-lg appearance-none cursor-pointer accent-[#344454] dark:accent-[#34B68A]"
                  aria-label="Operations Team Size"
                />
                <div className="flex justify-between text-[10px] text-[#6D7E8F] dark:text-[#8B9BB4] font-mono mt-1">
                  <span>2 members</span>
                  <span>20 members</span>
                  <span>40+ members</span>
                </div>
              </div>

              {/* Slider 3: Operating Companies */}
              <div className="bg-[#F6F8FA] dark:bg-[#292E35] p-5 rounded-2xl border border-[#CBD3DC] dark:border-[#343A43] shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor={companySliderId} className="text-xs font-bold text-[#344454] dark:text-[#E5E7EB] cursor-pointer">
                    Legal Entities & Subsidiary Companies
                  </label>
                  <span className="font-mono text-sm font-extrabold text-[#344454] dark:text-[#34B68A] bg-[#D8DFE6] dark:bg-[#292E35] px-2.5 py-0.5 rounded-lg border border-[#8B9BB4]/40 dark:border-[#34B68A]/40">
                    {companiesCount} {companiesCount === 1 ? 'Company' : 'Companies'}
                  </span>
                </div>
                <input
                  id={companySliderId}
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={companiesCount}
                  onChange={(e) => setCompaniesCount(Number(e.target.value))}
                  className="w-full h-2 bg-[#CBD3DC] dark:bg-[#343A43] rounded-lg appearance-none cursor-pointer accent-[#344454] dark:accent-[#34B68A]"
                  aria-label="Operating Companies"
                />
                <div className="flex justify-between text-[10px] text-[#6D7E8F] dark:text-[#8B9BB4] font-mono mt-1">
                  <span>1 entity</span>
                  <span>5 entities</span>
                  <span>10+ entities</span>
                </div>
              </div>
            </div>

            {/* RIGHT: Results Display Panel */}
            <div className="lg:col-span-5 bg-[#344454] dark:bg-[#1C1F24] rounded-2xl p-6 sm:p-8 text-white flex flex-col justify-between border border-[#283542] dark:border-[#343A43] shadow-sm">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#475768] dark:border-[#343A43] text-xs">
                  <span className="text-[#D8DFE6] dark:text-[#8B9BB4] font-semibold flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-[#8B9BB4] dark:text-[#34B68A]" />
                    Projected Value Reclaimed
                  </span>
                  <span className="bg-[#475768] dark:bg-[#1B281E] text-[#8B9BB4] dark:text-[#34B68A] px-2 py-0.5 rounded-full font-mono font-bold text-[10px] border dark:border-[#34B68A]/30">
                    {netRoiMultiplier}x Est. ROI
                  </span>
                </div>

                {/* Primary Metric: Annual Savings */}
                <div className="mt-5 mb-6">
                  <div className="text-xs text-[#D8DFE6] dark:text-[#8B9BB4] font-medium">Estimated Annual Financial Impact</div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-white mt-1 tracking-tight font-display">
                    ₹ {annualCostSaved.toLocaleString('en-IN')}
                    <span className="text-xs text-[#8B9BB4] dark:text-[#34B68A] font-normal ml-1">/ year</span>
                  </div>
                  <div className="text-[11px] text-[#D8DFE6] dark:text-[#8B9BB4] mt-1 font-mono">
                    ≈ ₹ {monthlyCostSaved.toLocaleString('en-IN')} / month saved in operational overhead
                  </div>
                </div>

                {/* Secondary Key Metric Cards */}
                <div className="space-y-3 pt-4 border-t border-[#475768] dark:border-[#343A43]">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#283542] dark:bg-[#152017] border border-[#475768] dark:border-[#343A43]">
                    <div className="flex items-center gap-2.5">
                      <Clock size={16} className="text-[#8B9BB4] dark:text-[#34B68A] shrink-0" />
                      <span className="text-xs text-[#D8DFE6] dark:text-[#8B9BB4]">Hours Saved Monthly</span>
                    </div>
                    <span className="font-mono text-sm font-bold text-white">
                      {hoursSavedPerMonth} hrs / mo
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#283542] dark:bg-[#152017] border border-[#475768] dark:border-[#343A43]">
                    <div className="flex items-center gap-2.5">
                      <Coins size={16} className="text-[#8B9BB4] dark:text-[#34B68A] shrink-0" />
                      <span className="text-xs text-[#D8DFE6] dark:text-[#8B9BB4]">DSO Cash Acceleration</span>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#8B9BB4] dark:text-[#34B68A]">
                      {dsoReductionDays} Days Faster
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#283542] dark:bg-[#152017] border border-[#475768] dark:border-[#343A43]">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck size={16} className="text-[#8B9BB4] dark:text-[#34B68A] shrink-0" />
                      <span className="text-xs text-[#D8DFE6] dark:text-[#8B9BB4]">GST Filing Time</span>
                    </div>
                    <span className="font-mono text-sm font-bold text-white">
                      80% Faster
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom CTA Button */}
              <div className="mt-6 pt-5 border-t border-[#475768] dark:border-[#343A43]">
                <Link
                  to="/try-free"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#F6F8FA] dark:bg-[#34B68A] text-[#344454] dark:text-[#17191D] text-xs font-bold hover:bg-white dark:hover:bg-[#34B68A] active:bg-[#E2E7EC] transition-colors shadow-xs group"
                >
                  <span>Experience These Savings in Free Trial</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <div className="text-center text-[10px] text-[#D8DFE6] dark:text-[#8B9BB4] mt-2">
                  Full access for 30 days • No credit card required
                </div>
              </div>
            </div>
          </div>
        </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}
