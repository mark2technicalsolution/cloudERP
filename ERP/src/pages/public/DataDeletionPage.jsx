import React from 'react';
import { Link } from 'react-router-dom';
import PublicLegalLayout from './PublicLegalLayout';

export default function DataDeletionPage() {
  return (
    <PublicLegalLayout
      title="User Data Deletion Instructions"
      subtitle="How to revoke Meta / Facebook permissions and permanently delete your data from Nexmool CRM / cloudERP."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Option 1: Remove Nexmool CRM from Your Facebook Account</h2>
        <p>To immediately revoke Facebook OAuth permissions and stop lead synchronization:</p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>Log in to your Facebook account and open <strong>Settings &amp; Privacy → Settings</strong>.</li>
          <li>Navigate to <strong>Security and Login → Business Integrations</strong> (or search for <em>Business Integrations</em>).</li>
          <li>Locate <strong>Nexmool CRM</strong> in the list of connected apps.</li>
          <li>Click <strong>Remove</strong> and confirm removal to revoke all Page and Lead Ads access tokens.</li>
        </ol>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Option 2: Disconnect Inside Nexmool CRM</h2>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>Sign in at <a href="https://www.mark2.in/erp/login" className="text-[var(--color-primary)] hover:underline">https://www.mark2.in/erp/login</a>.</li>
          <li>Open <strong>Sales &amp; CRM → Integrations &amp; Campaigns</strong>.</li>
          <li>Select your connected <strong>Meta / Facebook Lead Ads</strong> channel and click <strong>Disconnect / Delete</strong> to remove stored Page tokens and webhook subscriptions from your workspace.</li>
        </ol>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Option 3: Request Permanent Deletion via DPO Email</h2>
        <p>
          To request permanent deletion of all stored OAuth tokens, Page metadata, webhook logs, and synced lead records from Nexmool CRM servers,
          send an email to our Data Protection Officer (Mohit Kumar) at{' '}
          <a href="mailto:harshokallo@gmail.com" className="text-[var(--color-primary)] font-semibold hover:underline">harshokallo@gmail.com</a>{' '}
          with the subject line <strong>&quot;Nexmool CRM Data Deletion Request&quot;</strong> and include your organization/workspace name or connected Facebook Page ID.
        </p>
        <p className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
          <strong>Deletion Timeline:</strong> All verified deletion requests are permanently completed across active databases and webhook logs within{' '}
          <strong>48–72 hours</strong>, and confirmation is sent to your email address.
        </p>
      </section>

      <section className="space-y-1">
        <p className="text-xs text-slate-500">
          See also:{' '}
          <Link to="/privacy-policy" className="text-[var(--color-primary)] hover:underline">Privacy Policy</Link>
          {' • '}
          <Link to="/terms-of-service" className="text-[var(--color-primary)] hover:underline">Terms of Service</Link>
        </p>
      </section>
    </PublicLegalLayout>
  );
}
