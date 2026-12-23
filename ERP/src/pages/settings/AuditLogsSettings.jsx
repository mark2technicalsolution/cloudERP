import React from 'react';
import {
  SettingsLayout,
  SettingsPageHeader,
  SettingsCard,
} from '../../components/settings/shared';

export default function AuditLogsSettings() {
  return (
    <SettingsLayout>
      <SettingsPageHeader title="Audit & Logs" description="System activity and security events" />
      <SettingsCard>
        <div role="status" className="space-y-2 p-4">
          <h2 className="font-semibold text-[var(--color-text-primary)]">Audit feed not connected</h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Activity for this workspace is unavailable. This does not mean there were no events.
          </p>
        </div>
      </SettingsCard>
    </SettingsLayout>
  );
}
