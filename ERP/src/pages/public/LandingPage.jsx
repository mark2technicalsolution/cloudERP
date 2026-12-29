import React, { useState, useEffect } from 'react';
import { useAppSelector } from '../../app/hooks';
import { selectIsAuthenticated } from '../../features/auth/authSlice';
import {
  applyLandingSageTheme,
  applyAppearance,
  loadSavedAppearance,
} from '../../features/theme/themePresets';
import {
  LandingNavbar,
  LandingHero,
  LandingDemoPreview,
  LandingModules,
  LandingWorkflows,
  LandingFeatures,
  LandingSecurity,
  LandingRoiCalculator,
  LandingIndustryUseCases,
  LandingPricing,
  LandingCta,
  LandingFooter,
  LandingSignInModal,
} from './landing';

/**
 * Enterprise Nexmool ERP Public Landing Page
 * Permanently locked to the approved Sage Nature brand identity:
 * - 60% Dominant Canvas: #ECEFF2
 * - 30% Secondary Surfaces & Accents: #8B9BB4
 * - 10% Primary Forest Green Action & Headings: #344454
 *
 * Fully separated from the ERP application Theme Studio and Dark Mode settings.
 */
export default function LandingPage() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const resolvedTheme = useAppSelector((s) => s.theme?.resolvedTheme || 'light');
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState('crm');

  // Enforce Sage Nature palette (Light or Dark) on public website & restore ERP theme on exit
  useEffect(() => {
    applyLandingSageTheme(resolvedTheme);

    return () => {
      // Re-apply the user's ERP theme when navigating away from the public Landing Page
      const savedSettings = loadSavedAppearance();
      applyAppearance(savedSettings);
    };
  }, [resolvedTheme]);

  // Set document title & meta tags for SEO
  useEffect(() => {
    document.title = 'Nexmool ERP — Complete CRM, Sales, Inventory, Manufacturing, Accounting & Automation Suite';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Nexmool ERP unifies Sales & CRM, Quotation-to-Invoice, Procurement, Multi-Warehouse Inventory, Manufacturing, Double-Entry Accounting & GST, Visual Workflow Automation, Team Chat, and Multi-Tenant SSO.'
      );
    }
  }, []);

  const handleOpenSignIn = () => {
    setSignInModalOpen(true);
  };

  return (
    <div
      className="landing-page-root min-h-screen bg-[var(--color-bg-base)] dark:bg-[#17191D] font-sans text-[var(--color-text-primary)] dark:text-[#E5E7EB] selection:bg-[#8B9BB4]/30 selection:text-[#344454] overflow-x-clip transition-colors duration-300"
      data-landing-page="true"
    >
      {/* 1. Navigation Header with Announcement & Smooth-scroll Nav links */}
      <LandingNavbar
        isAuthenticated={isAuthenticated}
        onOpenSignIn={handleOpenSignIn}
      />

      {/* 2. Hero Section with Interactive Live Workspace Demo Preview */}
      <LandingHero onOpenSignIn={handleOpenSignIn} onSelectModule={setSelectedModuleId}>
        <LandingDemoPreview />
      </LandingHero>

      {/* 3. Integrated Capabilities & 11-Module Grid (#modules) */}
      <LandingModules
        selectedModuleId={selectedModuleId}
        onSelectModule={setSelectedModuleId}
      />

      {/* 4. Connected Pipelines & Approval Governance Visualizer (#workflows) */}
      <LandingWorkflows onSelectModule={setSelectedModuleId} />

      {/* 5. Enterprise Benefits & Features Grid (#features) */}
      <LandingFeatures />

      {/* 6. Multi-Company Architecture & Tenant Isolation (#security) */}
      <LandingSecurity />

      {/* 7. Interactive Business ROI & Value Assessment Calculator (#roi-calculator) */}
      <LandingRoiCalculator />

      {/* 8. Targeted Industry Workflows & Verified Integrations (#industries) */}
      <LandingIndustryUseCases onSelectModule={setSelectedModuleId} />

      {/* 9. Transparent Evaluation Plans & Interactive FAQs (#pricing) */}
      <LandingPricing />

      {/* 10. Bottom High-Conversion Call to Action */}
      <LandingCta onOpenSignIn={handleOpenSignIn} />

      {/* 11. Enterprise Footer with Smooth Scroll Links */}
      <LandingFooter onOpenSignIn={handleOpenSignIn} onSelectModule={setSelectedModuleId} />

      {/* 12. Accessible Organization Login Portal Finder Modal */}
      <LandingSignInModal
        isOpen={signInModalOpen}
        onClose={() => setSignInModalOpen(false)}
      />
    </div>
  );
}
