import React from 'react';
import { Zap, Clock, Plus } from 'lucide-react';
import PageHeader from '../../../../components/common/PageHeader.jsx';
import Button from '../../../../components/common/Button.jsx';

export function AutomationStudioHeader({ onOpenExecutions, onCreateNew }) {
  return (
    <PageHeader
      title="Automation Studio"
      description="Build, publish, and inspect automated workflows across Nexmool CloudERP modules and external APIs."
      icon={Zap}
    >
      <Button
        variant="secondary"
        size="md"
        icon={Clock}
        onClick={onOpenExecutions}
      >
        Execution Logs
      </Button>
      <Button
        variant="primary"
        size="md"
        icon={Plus}
        onClick={onCreateNew}
      >
        New Workflow
      </Button>
    </PageHeader>
  );
}

export default AutomationStudioHeader;
