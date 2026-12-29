/**
 * @fileoverview Node categorization, type identifiers, and visual styling constants
 * for the visual automation builder.
 */

export const NODE_CATEGORIES = Object.freeze({
  TRIGGER: 'trigger',
  LOGIC: 'logic',
  TRANSFORM: 'transform',
  CONNECTOR: 'connector',
  ERP: 'erp',
});

export const CATEGORY_METADATA = Object.freeze({
  [NODE_CATEGORIES.TRIGGER]: {
    label: 'Triggers',
    description: 'Entry points that initiate a workflow run on events, webhooks, or schedules.',
    color: 'emerald',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  [NODE_CATEGORIES.LOGIC]: {
    label: 'Logic & Flow',
    description: 'Control flow structures, conditional branches, delays, and loops.',
    color: 'amber',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  [NODE_CATEGORIES.TRANSFORM]: {
    label: 'Data Transform',
    description: 'Set variables, map fields, format JSON, and calculate values.',
    color: 'sky',
    badgeClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  [NODE_CATEGORIES.CONNECTOR]: {
    label: 'External Connectors',
    description: 'Outbound HTTP requests, webhooks, and third-party APIs.',
    color: 'purple',
    badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  },
  [NODE_CATEGORIES.ERP]: {
    label: 'Nexmool ERP Actions',
    description: 'Direct actions on Sales, Inventory, Manufacturing, and Communications.',
    color: 'indigo',
    badgeClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  },
});

export const NODE_TYPES = Object.freeze({
  // Triggers
  TRIGGER_MANUAL: 'trigger:manual',
  TRIGGER_WEBHOOK: 'trigger:webhook',
  TRIGGER_SCHEDULE: 'trigger:schedule',
  TRIGGER_EVENT: 'trigger:event',

  // Logic
  CONDITION_IF: 'condition:if',
  FLOW_DELAY: 'flow:delay',

  // Transform
  TRANSFORM_SET: 'transform:set',

  // Connectors
  HTTP_REQUEST: 'connector:http',
  COMMUNICATION_EMAIL: 'connector:email',

  // ERP Actions
  ERP_CRM_LEAD: 'erp:crm:lead',
  ERP_CRM_TASK_CREATE: 'erp:crm:task:create',
  ERP_CRM_ACTIVITY_LOG: 'erp:crm:activity:log',
  ERP_INVENTORY_STOCK: 'erp:inventory:stock',
  ERP_MANUFACTURING_ORDER: 'erp:manufacturing:order',
  ERP_APPROVAL_SUBMIT: 'erp:approval:submit',
  ERP_ACCOUNT_INVOICE_CREATE: 'erp:account:invoice:create',
});

export const WORKFLOW_STATUSES = Object.freeze({
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  ARCHIVED: 'ARCHIVED',
});

export const EXECUTION_STATUSES = Object.freeze({
  QUEUED: 'QUEUED',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  TIMED_OUT: 'TIMED_OUT',
});
