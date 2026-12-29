import React from 'react';
import { Link } from 'react-router-dom';
import PublicLegalLayout from './PublicLegalLayout';

export default function TermsOfServicePage() {
  return (
    <PublicLegalLayout
      title="Terms of Service"
      subtitle="B2B SaaS terms governing the use of Nexmool CRM and cloudERP services."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">1. Acceptance of Terms</h2>
        <p>
          By accessing or using <strong>Nexmool CRM / cloudERP</strong> (<a href="https://www.mark2.in" className="text-[var(--color-primary)] hover:underline">https://www.mark2.in</a>),
          operated by <strong>Nexmool (Mohit Kumar)</strong>, Patna, Bihar 800008, India, you agree to these B2B SaaS Terms of Service on behalf of your organization.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">2. Authorized Meta / Facebook Integration Use</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>You represent and warrant that you may only connect Facebook Pages, Business Portfolios, Lead Generation Forms, and Ad Accounts that you own or are explicitly authorized to manage.</li>
          <li>Your use of Meta Lead Ads synchronization within Nexmool CRM must comply at all times with Meta Platform Terms, Developer Policies, and applicable data-protection laws.</li>
          <li>You are responsible for obtaining any required end-user consents and providing accurate privacy disclosures on your Facebook Lead Generation Forms.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">3. Workspace Security &amp; Acceptable Use</h2>
        <p>
          Customers are responsible for maintaining the confidentiality of their workspace credentials, OAuth connections, and webhook endpoints.
          Automated abuse, unauthorized cross-tenant access attempts, or unlawful scraping are strictly prohibited.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">4. Data Handling &amp; Termination</h2>
        <p>
          Our collection and processing of integration and lead data are governed by our{' '}
          <Link to="/privacy-policy" className="text-[var(--color-primary)] font-medium hover:underline">Privacy Policy</Link>.
          You may revoke access or request full data removal at any time via our{' '}
          <Link to="/data-deletion" className="text-[var(--color-primary)] font-medium hover:underline">Data Deletion Instructions</Link>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">5. Governing Law &amp; Contact</h2>
        <p>
          These Terms are governed by the laws of <strong>India</strong>, with jurisdiction in Patna, Bihar.
          For legal or compliance inquiries, email{' '}
          <a href="mailto:harshokallo@gmail.com" className="text-[var(--color-primary)] hover:underline">harshokallo@gmail.com</a>.
        </p>
      </section>
    </PublicLegalLayout>
  );
}
