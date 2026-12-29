import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import PATHS from '../../../routes/paths.js';
import { CANONICAL_MODULES } from '../../../utils/moduleNormalization.js';
import {
  buildDynamicSidebar,
  getModuleNavigationBlueprint,
  hasPermission,
} from '../../../layouts/dynamicSidebarConfig.js';

describe('Automation Builder Routing & Authorization Test Suite', () => {
  it('1. Verifies PATHS.AUTOMATION routes are properly defined', () => {
    assert.ok(PATHS.AUTOMATION, 'PATHS.AUTOMATION must exist');
    assert.equal(PATHS.AUTOMATION.ROOT, '/automation');
    assert.equal(PATHS.AUTOMATION.WORKFLOWS, '/automation/workflows');
    assert.equal(PATHS.AUTOMATION.WORKFLOW_DETAIL('wf-101'), '/automation/workflows/wf-101');
    assert.equal(PATHS.AUTOMATION.WORKFLOW_DETAIL(), '/automation/workflows/:workflowId');
    assert.equal(PATHS.AUTOMATION.EXECUTIONS, '/automation/executions');
    assert.equal(PATHS.AUTOMATION.EXECUTION_DETAIL('exec-202'), '/automation/executions/exec-202');
    assert.equal(PATHS.AUTOMATION.EXECUTION_DETAIL(), '/automation/executions/:executionId');
    assert.equal(PATHS.AUTOMATION.BUILDER('wf-101'), '/automation/wf-101');
    assert.equal(PATHS.AUTOMATION.BUILDER(), '/automation/:id');
  });

  it('2. Verifies module blueprint generates Automation Builder item for Workflow module', () => {
    const authContext = {
      user: { role: 'system_admin', email: 'admin@mark2.in' },
      activeCompanyId: 'comp-101',
      currentCompany: { id: 'comp-101', name: 'Nexmool Corp' },
      modules: [{ name: 'WORKFLOW', active: true }],
      permissions: ['WORKFLOW_DEFINITIONS:READ', 'WORKFLOW:READ', 'WORKFLOW_DEFINITIONS:CREATE'],
    };

    const items = getModuleNavigationBlueprint(CANONICAL_MODULES.WORKFLOW, '', authContext);
    assert.ok(Array.isArray(items) && items.length > 0, 'Workflow blueprint must return items');

    const automationItem = items.find((c) => c.id === 'workflow-automation-builder');
    assert.ok(automationItem, 'Automation Builder item must be present in Workflow navigation blueprint');
    assert.equal(automationItem.path, '/automation');
    assert.equal(automationItem.featureCode, 'WORKFLOW_DEFINITIONS');
    assert.equal(automationItem.action, 'READ');
  });

  it('3. Verifies authorization checks: permission required to read workflow definitions', () => {
    const authorizedContext = {
      user: { role: 'admin' },
      modules: [{ name: 'WORKFLOW', active: true }],
      permissions: ['WORKFLOW_DEFINITIONS:READ'],
    };

    const unauthorizedContext = {
      user: { role: 'viewer' },
      modules: [{ name: 'WORKFLOW', active: true }],
      permissions: ['SOME_OTHER_PERMISSION:READ'],
    };

    const isAuthorized = hasPermission(
      authorizedContext,
      'WORKFLOW_DEFINITIONS',
      'READ',
      CANONICAL_MODULES.WORKFLOW
    );
    assert.equal(isAuthorized, true, 'User with WORKFLOW_DEFINITIONS:READ must be authorized');

    const isUnauthorized = hasPermission(
      unauthorizedContext,
      'WORKFLOW_DEFINITIONS',
      'READ',
      CANONICAL_MODULES.WORKFLOW
    );
    assert.equal(isUnauthorized, false, 'User without WORKFLOW_DEFINITIONS:READ must NOT be authorized');
  });

  it('4. Renders Automation Studio under SSO & Administration for kasera OWNER with WORKFLOW features', () => {
    const kaseraCompanyId = 'f29bed4e-9fa0-49c2-8921-a525834e99e9';
    const ownerAuthContext = {
      user: { id: 'owner-1', role: 'OWNER', email: 'owner@kasera.in' },
      activeCompanyId: kaseraCompanyId,
      currentCompany: { id: kaseraCompanyId, code: 'KASERA', name: 'kasera' },
      accessMode: 'FULL',
      modules: [
        { code: 'sso', canonical: 'SSO', active: true },
        { code: 'workflow', canonical: 'WORKFLOW', active: true },
      ],
      features: [
        { featureCode: 'DASHBOARD', moduleName: 'SSO', active: true },
        { featureCode: 'USER_MANAGEMENT', moduleName: 'SSO', active: true },
        { featureCode: 'SESSION_MANAGEMENT', moduleName: 'SSO', active: true },
        { featureCode: 'WORKFLOW_TASKS', moduleName: 'WORKFLOW', active: true },
        { featureCode: 'WORKFLOW', moduleName: 'WORKFLOW', active: true },
      ],
      permissions: [
        'DASHBOARD:READ',
        'USER_MANAGEMENT:READ',
        'SESSION_MANAGEMENT:READ',
        'WORKFLOW_TASKS:READ',
        'WORKFLOW:READ',
      ],
    };

    const sidebar = buildDynamicSidebar({
      authContext: ownerAuthContext,
      companyId: kaseraCompanyId,
      userRole: 'OWNER',
    });

    const ssoSection = sidebar.find((s) => s.id === 'admin' || s.label === 'SSO & Administration');
    assert.ok(ssoSection, 'SSO & Administration section must be visible for OWNER');

    const childIds = ssoSection.children.map((c) => c.id);
    assert.ok(childIds.includes('admin-dashboard'), 'Admin Dashboard must remain visible');
    assert.ok(childIds.includes('users'), 'User Management must remain visible');
    assert.ok(childIds.includes('sessions'), 'Session Management must remain visible');
    assert.ok(childIds.includes('workflow-approval-requests'), 'Approval Requests must remain visible');
    assert.ok(childIds.includes('workflow-approvals'), 'Workflow & Approvals must remain visible');
    assert.ok(childIds.includes('admin-automation-studio'), 'Automation Studio must be visible for kasera OWNER');

    const automationEntry = ssoSection.children.find((c) => c.id === 'admin-automation-studio');
    assert.equal(automationEntry.path, '/automation');
  });
});
