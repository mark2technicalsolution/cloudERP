import React from 'react';
import { Link } from 'react-router-dom';
import PublicLegalLayout from './PublicLegalLayout';

export default function PrivacyPolicyPage() {
  return (
    <PublicLegalLayout
      title="Privacy Policy"
      subtitle="How Nexmool CRM / cloudERP collects, uses, stores, and protects data, including Meta / Facebook Lead Ads integrations."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">1. Who We Are</h2>
        <p>
          Nexmool CRM and cloudERP (<a href="https://www.mark2.in" className="text-[var(--color-primary)] hover:underline">https://www.mark2.in</a>)
          is a B2B enterprise resource planning and customer relationship management platform operated by{' '}
          <strong>Nexmool (Mohit Kumar)</strong>, located in <strong>Patna, Bihar 800008, India</strong>.
        </p>
        <p>
          For privacy questions or Data Protection Officer (DPO) requests, contact{' '}
          <a href="mailto:harshokallo@gmail.com" className="text-[var(--color-primary)] hover:underline">harshokallo@gmail.com</a>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">2. Data Collected via Meta / Facebook OAuth 2.0</h2>
        <p>
          When an authorized business user connects a Facebook Page to Nexmool CRM via Meta OAuth 2.0, we request only the
          permissions required to operate Lead Ads synchronization (`leads_retrieval`, `pages_show_list`,
          `pages_read_engagement`, `pages_manage_metadata`, and `business_management`). Specifically, we collect:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Facebook Page Metadata:</strong> Page ID, Page name, and active Lead Generation Form IDs/names.</li>
          <li><strong>OAuth Access Tokens:</strong> Encrypted user and Page access tokens used to subscribe to `leadgen` webhooks and retrieve lead submissions.</li>
          <li><strong>Submitted Lead Data:</strong> Contact and inquiry fields submitted by prospective customers on connected Lead Gen forms (such as full name, email address, phone number, company/city, and custom form answers).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">3. How We Use &amp; Isolate Data</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>All Meta/Facebook data is used <strong>strictly</strong> to ingest, route, and display leads inside the connecting customer&apos;s multi-tenant, company-isolated Nexmool CRM workspace.</li>
          <li>We <strong>never sell, rent, or trade</strong> personal data or Meta lead records to third parties, data brokers, or unrelated advertisers.</li>
          <li>Access tokens and webhook credentials are stored securely with strict tenant isolation (`companyId`) and role-based access control.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">4. Data Retention &amp; Deletion</h2>
        <p>
          Connected Page tokens and lead records are retained only while the customer&apos;s workspace and integration remain active.
          Users may disconnect the integration at any time or request permanent deletion by following our{' '}
          <Link to="/data-deletion" className="text-[var(--color-primary)] font-medium hover:underline">
            User Data Deletion Instructions
          </Link>{' '}
          or emailing <a href="mailto:harshokallo@gmail.com" className="text-[var(--color-primary)] hover:underline">harshokallo@gmail.com</a>.
        </p>
      </section>
    </PublicLegalLayout>
  );
}
