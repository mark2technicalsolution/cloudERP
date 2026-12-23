import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTabAutomations, mapEventNameToTabKey } from '../tabAutomationResolver.js';
import { purchaseTabs, gstMasterTabs, inventoryTabs, crmCoreTabs, manufacturingTabs, detectModuleFromTabs } from '../tabConfig.js';

describe('ModuleTabs Automation-Aware Tab Resolver Test Suite', () => {
  it('1. Returns empty map when no active automations exist (normal fallback)', () => {
    assert.deepEqual(resolveTabAutomations([]), {});
    assert.deepEqual(resolveTabAutomations(null), {});
    assert.deepEqual(
      resolveTabAutomations([
        {
          id: 'wf-draft',
          name: 'Draft PO Flow',
          status: 'DRAFT',
          triggerConfig: JSON.stringify({ eventName: 'PURCHASE_ORDER_CREATED' }),
        },
        {
          id: 'wf-inactive',
          name: 'Inactive RFQ Flow',
          status: 'INACTIVE',
          triggerConfig: JSON.stringify({ eventName: 'RFQ_SENT' }),
        },
      ]),
      {}
    );
  });

  it('2. Maps all 7 Purchase lifecycle events to the corresponding purchaseTabs keys', () => {
    const activeWorkflows = [
      {
        id: 'wf-pr',
        name: 'ERP Purchase Requisition Approval',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'PURCHASE_REQUISITION_CREATED' }),
      },
      {
        id: 'wf-rfq',
        name: 'ERP RFQ Dispatch & Quote Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'RFQ_SENT' }),
      },
      {
        id: 'wf-sq',
        name: 'ERP Supplier Quote Comparison Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'SUPPLIER_QUOTE_RECEIVED' }),
      },
      {
        id: 'wf-po',
        name: 'ERP Purchase Order Approval Flow',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'PURCHASE_ORDER_CREATED' }),
      },
      {
        id: 'wf-grn',
        name: 'ERP Goods Receipt Stock Notify',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'GOODS_RECEIPT_POSTED' }),
      },
      {
        id: 'wf-pi',
        name: 'ERP Purchase Invoice Approval',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'AP_INVOICE_CREATED' }),
      },
      {
        id: 'wf-pay',
        name: 'ERP Vendor Payment Posted Ack',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'AP_PAYMENT_POSTED' }),
      },
    ];

    const resolved = resolveTabAutomations(activeWorkflows);
    // The AP payment event belongs to Payments. The separate voucher tab has no event in this fixture.
    assert.equal(resolved['payment-vouchers'], undefined);
    const apTabs = purchaseTabs.filter(tab => tab.key !== 'payment-vouchers');
    assert.equal(apTabs.length, 7);
    apTabs.forEach((tab) => {
      assert.equal(resolved[tab.key]?.count, 1, `Expected 1 active automation for tab ${tab.key}`);
    });
    assert.equal(resolved['purchase-orders'].workflows[0].name, 'ERP Purchase Order Approval Flow');
  });

  it('3. Deduplicates multiple nodes/triggers from the same workflow and counts distinct workflows', () => {
    const resolved = resolveTabAutomations([
      {
        id: 'wf-1',
        name: 'PO Dual Trigger Flow',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'PURCHASE_ORDER_CREATED' }),
        publishedGraph: JSON.stringify({
          nodes: [
            { id: 't1', nodeType: 'trigger:event', configuration: { eventType: 'PURCHASE_ORDER_CREATED' } },
            { id: 'a1', nodeType: 'erp:approval:submit', configuration: { documentType: 'PURCHASE_ORDER' } },
          ],
        }),
      },
      {
        id: 'wf-2',
        name: 'PO Second Flow',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'purchase_order.approved' }),
      },
    ]);

    assert.equal(resolved['purchase-orders'].count, 2);
    assert.deepEqual(
      resolved['purchase-orders'].workflows.map((w) => w.name),
      ['PO Dual Trigger Flow', 'PO Second Flow']
    );
  });

  it('4. Maps Sales and Expense event keys accurately', () => {
    assert.equal(mapEventNameToTabKey('QUOTATION_CREATED'), 'quotations');
    assert.equal(mapEventNameToTabKey('SALES_ORDER_APPROVED'), 'orders');
    assert.equal(mapEventNameToTabKey('DELIVERY_CHALLAN_CANCELLED'), 'delivery-challans');
    assert.equal(mapEventNameToTabKey('PAYMENT_RECEIVED'), 'receipt-vouchers');
    assert.equal(mapEventNameToTabKey('EXPENSE_REQUEST_SUBMITTED'), 'requests');
    assert.equal(mapEventNameToTabKey('EXPENSE_APPROVED'), 'expenses');
    assert.equal(mapEventNameToTabKey('REIMBURSEMENT_REQUESTED'), 'reimbursements');
    assert.equal(mapEventNameToTabKey('REIMBURSEMENT_PAID'), 'reimbursements');
  });

  it('5. Maps all 4 Expenses system-default workflows to requests, expenses, and reimbursements tabs', () => {
    const resolved = resolveTabAutomations([
      {
        id: 'wf-exp-req',
        name: 'ERP Expense Request -> Finance Approval Flow',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'EXPENSE_REQUEST_CREATED' }),
      },
      {
        id: 'wf-exp-rej',
        name: 'ERP Expense Request Rejected -> Requester Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'EXPENSE_REQUEST_REJECTED' }),
      },
      {
        id: 'wf-exp-app',
        name: 'ERP Expense Approved -> Finance & Ledger Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'EXPENSE_APPROVED' }),
      },
      {
        id: 'wf-reimb',
        name: 'ERP Reimbursement -> Approval & Payout Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'REIMBURSEMENT_REQUESTED' }),
      },
    ]);

    assert.equal(resolved.requests?.count, 2);
    assert.equal(resolved.expenses?.count, 1);
    assert.equal(resolved.reimbursements?.count, 1);
    assert.equal(resolved.reports, undefined);
  });

  it('6. Detects GST_MASTER tabs and falls back cleanly when no GST automations exist', () => {
    assert.equal(detectModuleFromTabs(gstMasterTabs), 'GST_MASTER');
    assert.deepEqual(
      gstMasterTabs.map((t) => t.key),
      ['registrations', 'states']
    );
    assert.deepEqual(resolveTabAutomations([]), {});
  });

  it('7. Verifies Inventory top bar tabs order and maps Inventory automations', () => {
    assert.equal(detectModuleFromTabs(inventoryTabs), 'INVENTORY');
    assert.deepEqual(
      inventoryTabs.map((t) => t.label),
      [
        'Opening Stock',
        'Stock Reservations',
        'Stock Transfers',
        'Stock Adjustments',
        'Stock Movements',
        'Inventory Posting',
      ]
    );

    const resolved = resolveTabAutomations([
      {
        id: 'wf-inv-res',
        name: 'Inventory Stock Reservation -> Hold & Shortfall Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'STOCK_RESERVATION_CREATED' }),
      },
      {
        id: 'wf-inv-trf',
        name: 'Inventory Stock Transfer -> Warehouse Approval Flow',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'STOCK_TRANSFER_CREATED' }),
      },
      {
        id: 'wf-inv-adj',
        name: 'Inventory Stock Adjustment -> Damage/Loss & Value Approval',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'STOCK_ADJUSTMENT_SUBMITTED' }),
      },
      {
        id: 'wf-inv-post',
        name: 'Inventory Posting -> Accounting & Audit Notification',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'INVENTORY_POSTING_COMPLETED' }),
      },
    ]);

    assert.equal(resolved['opening-stock'], undefined);
    assert.equal(resolved['stock-reservations']?.count, 1);
    assert.equal(resolved['stock-transfers']?.count, 1);
    assert.equal(resolved['stock-adjustments']?.count, 1);
    assert.equal(resolved['stock-movements'], undefined);
    assert.equal(resolved['inventory-posting']?.count, 1);
  });

  it('8. Detects CRM tabs and maps LEAD_CREATED, LEAD_QUALIFIED (Account & Contact), OPPORTUNITY_WON, and CRM_TASK_CREATED automations', () => {
    assert.equal(detectModuleFromTabs(crmCoreTabs), 'CRM');
    assert.deepEqual(
      crmCoreTabs.map((t) => t.label),
      ['Leads', 'Accounts', 'Contacts', 'Opportunities', 'Tasks & Activities']
    );
    const resolved = resolveTabAutomations([
      {
        id: 'wf-crm-lead',
        name: 'CRM Lead Created -> First-Touch SLA & Sales Manager Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'LEAD_CREATED' }),
      },
      {
        id: 'wf-crm-lead-to-acc-contact',
        name: 'CRM Qualified Lead -> Auto-Create Account & Contact',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'LEAD_QUALIFIED' }),
        draftGraph: JSON.stringify({
          nodes: [
            { id: 'n1', type: 'erp:crm:account:create', configuration: { documentType: 'CRM_ACCOUNT' } },
            { id: 'n2', type: 'erp:crm:contact:create', configuration: { documentType: 'CRM_CONTACT' } },
          ],
          edges: [],
        }),
      },
      {
        id: 'wf-crm-opp',
        name: 'CRM Opportunity Won -> Deal Celebration & Billing Handoff',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'OPPORTUNITY_WON' }),
      },
      {
        id: 'wf-crm-task',
        name: 'CRM Task Created -> Assignee Follow-Up Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'CRM_TASK_CREATED' }),
      },
    ]);

    assert.equal(resolved.leads?.count, 2);
    assert.equal(resolved.accounts?.count, 1);
    assert.equal(resolved.contacts?.count, 1);
    assert.equal(resolved.opportunities?.count, 1);
    assert.equal(resolved.tasks?.count, 1);
  });

  it('9. Detects Manufacturing workflow-stage tabs (excluding Dashboard & Work Centers) and maps all 5 active workflows to ⚡ badges', () => {
    assert.equal(detectModuleFromTabs(manufacturingTabs), 'MANUFACTURING');
    assert.deepEqual(
      manufacturingTabs.map((t) => t.label),
      [
        'Bill of Materials',
        'Production Orders',
        'Material Consumption',
        'Job Cards',
        'Batches & Quality',
        'WIP Tracking',
      ]
    );
    const resolved = resolveTabAutomations([
      {
        id: 'wf-mfg-po',
        name: 'Production Order Created -> Approval & Shop-Floor Notification',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'PRODUCTION_ORDER_CREATED' }),
      },
      {
        id: 'wf-mfg-bom',
        name: 'Bill of Materials Approved -> Production & Inventory Notification',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'BOM_APPROVED' }),
      },
      {
        id: 'wf-mfg-mc',
        name: 'Material Consumption Posted -> Inventory & Accounts Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'MATERIAL_CONSUMPTION_POSTED' }),
      },
      {
        id: 'wf-mfg-qc',
        name: 'Batch Quality Hold -> QC & Production Escalation Alert',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'BATCH_QUALITY_FAILED' }),
      },
      {
        id: 'wf-mfg-wip',
        name: 'WIP & Job Card Completed -> Finished Goods Ready Notification',
        status: 'ACTIVE',
        triggerConfig: JSON.stringify({ eventName: 'WIP_COMPLETED' }),
      },
    ]);

    assert.equal(resolved['boms']?.count, 1);
    assert.equal(resolved['production-orders']?.count, 1);
    assert.equal(resolved['material-consumption']?.count, 1);
    assert.equal(resolved['job-cards'], undefined);
    assert.equal(resolved['batches']?.count, 1);
    assert.equal(resolved['wip']?.count, 1);
    assert.equal(mapEventNameToTabKey('JOB_CARD_COMPLETED'), 'job-cards');
  });
});
