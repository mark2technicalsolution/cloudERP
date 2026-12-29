/**
 * @fileoverview API Client for Nexmool CloudERP Automation Builder.
 * Wraps backend endpoints for workflow CRUD, drafts, validations, versioning,
 * rollbacks, and test executions.
 */

import apiClient from '../../../api/common/client.js';

const BASE_PATH = '/api/v1/workflow/automation';
const ADMIN_TEMPLATES_PATH = '/api/v1/workflow/admin/templates';

const toJsonString = (value) => {
  if (value === undefined || value === null) return value;
  return typeof value === 'string' ? value : JSON.stringify(value);
};

export const normalizeWorkflowRequestPayload = (payload = {}) => {
  if (!payload || typeof payload !== 'object') return payload;
  const normalized = { ...payload };
  if ('draftGraph' in normalized) {
    normalized.draftGraph = toJsonString(normalized.draftGraph);
  }
  if ('triggerConfig' in normalized) {
    normalized.triggerConfig = toJsonString(normalized.triggerConfig);
  }
  return normalized;
};

export const normalizeTriggerExecutionPayload = ({
  triggerSource = 'MANUAL_TEST',
  triggerPayload,
  payload = {},
  workflowVersionId,
  idempotencyKey,
} = {}) => {
  const effectivePayload = triggerPayload !== undefined ? triggerPayload : payload;
  return {
    ...(workflowVersionId ? { workflowVersionId } : {}),
    triggerSource,
    triggerPayload: toJsonString(effectivePayload ?? {}),
    ...(idempotencyKey ? { idempotencyKey } : {}),
  };
};

export const normalizePublishWorkflowPayload = ({
  changeSummary = 'Published via Automation Builder',
  activateImmediately = true,
} = {}) => ({
  changeSummary: changeSummary || 'Published via Automation Builder',
  activateImmediately: activateImmediately == null ? true : Boolean(activateImmediately),
});

export const normalizeValidationResult = (response, clientWarnings = []) => {
  const result = response?.data || response || {};
  const isValid = Boolean(result.isValid ?? result.valid);
  const errors = Array.isArray(result.errors)
    ? result.errors.filter(Boolean)
    : result.message && !isValid
    ? [result.message]
    : [];
  const backendWarnings = Array.isArray(result.warnings) ? result.warnings.filter(Boolean) : [];
  return {
    isValid,
    errors,
    warnings: [...backendWarnings, ...(Array.isArray(clientWarnings) ? clientWarnings : [])],
    nodeCount: result.nodeCount ?? null,
    edgeCount: result.edgeCount ?? null,
    triggerNodeId: result.triggerNodeId ?? null,
  };
};

export const automationApi = {
  // ─── Workflows CRUD ───────────────────────────────────────────────────────
  
  /**
   * Fetch paginated list of automation workflows with search and status filters.
   */
  getWorkflows: async ({ page = 0, size = 20, status, search, companyId } = {}) => {
    const params = { page, size };
    if (status && status !== 'ALL') params.status = status;
    if (search) params.search = search;
    if (companyId) params.companyId = companyId;

    const res = await apiClient.get(`${BASE_PATH}/workflows`, { params });
    return res.data;
  },

  /**
   * Get single workflow details by ID (including draftGraph and publishedVersion).
   */
  getWorkflowById: async (id, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.get(`${BASE_PATH}/workflows/${id}`, { params });
    return res.data;
  },

  /**
   * Create a new automation workflow.
   */
  createWorkflow: async (payload, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.post(
      `${BASE_PATH}/workflows`,
      { data: normalizeWorkflowRequestPayload(payload) },
      { params }
    );
    return res.data;
  },

  /**
   * Update draft graph and settings for a workflow.
   */
  saveDraft: async (id, payload, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.put(
      `${BASE_PATH}/workflows/${id}/draft`,
      { data: normalizeWorkflowRequestPayload(payload) },
      { params }
    );
    return res.data;
  },

  /**
   * Validate a draft graph against backend DAG compiler rules (cycles, connectivity, schema).
   */
  validateWorkflow: async (id, payload, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.post(
      `${BASE_PATH}/workflows/${id}/validate`,
      { data: normalizeWorkflowRequestPayload(payload) },
      { params }
    );
    return res.data;
  },

  /**
   * Publish a draft as an immutable version.
   */
  publishWorkflow: async (id, payload = {}, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.post(
      `${BASE_PATH}/workflows/${id}/publish`,
      { data: normalizePublishWorkflowPayload(payload) },
      { params }
    );
    return res.data;
  },

  /**
   * Fetch immutable version history for a workflow.
   */
  getVersionHistory: async (id, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.get(`${BASE_PATH}/workflows/${id}/versions`, { params });
    return res.data;
  },

  /**
   * Rollback a workflow to a historical version.
   */
  rollbackToVersion: async (id, versionNumber, { companyId } = {}) => {
    const params = { versionNumber };
    if (companyId) params.companyId = companyId;
    const res = await apiClient.post(`${BASE_PATH}/workflows/${id}/rollback`, null, { params });
    return res.data;
  },

  /**
   * Delete / archive a workflow.
   */
  deleteWorkflow: async (id, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.delete(`${BASE_PATH}/workflows/${id}`, { params });
    return res.data;
  },

  // ─── Execution & Test Runs ────────────────────────────────────────────────

  /**
   * Trigger an execution / test run for a workflow.
   */
  triggerExecution: async (workflowId, request = {}, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.post(
      `${BASE_PATH}/executions/trigger/${workflowId}`,
      { data: normalizeTriggerExecutionPayload(request) },
      { params }
    );
    return res.data;
  },

  /**
   * Get execution run details by execution ID.
   */
  getExecutionById: async (executionId, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.get(`${BASE_PATH}/executions/${executionId}`, { params });
    return res.data;
  },

  /**
   * Get per-node step execution details (debugger trace).
   */
  getExecutionSteps: async (executionId, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.get(`${BASE_PATH}/executions/${executionId}/steps`, { params });
    return res.data;
  },

  /**
   * List historical execution runs for a workflow.
   */
  listExecutions: async ({ workflowId, status, page = 0, size = 20, companyId } = {}) => {
    const params = { page, size };
    if (workflowId) params.workflowId = workflowId;
    if (status && status !== 'ALL') params.status = status;
    if (companyId) params.companyId = companyId;

    const res = await apiClient.get(`${BASE_PATH}/executions`, { params });
    return res.data;
  },

  /**
   * Toggle active/inactive state of a company automation workflow.
   */
  toggleWorkflowActive: async (id, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.post(`${BASE_PATH}/workflows/${id}/toggle-active`, null, { params });
    return res.data;
  },

  // ─── SystemAdmin Global Default Workflow Templates ─────────────────────────

  getAdminTemplates: async () => {
    const res = await apiClient.get(ADMIN_TEMPLATES_PATH);
    return res.data;
  },

  getAdminTemplateById: async (id) => {
    const res = await apiClient.get(`${ADMIN_TEMPLATES_PATH}/${id}`);
    return res.data;
  },

  createAdminTemplate: async (payload) => {
    const res = await apiClient.post(ADMIN_TEMPLATES_PATH, {
      data: normalizeWorkflowRequestPayload(payload),
    });
    return res.data;
  },

  updateAdminTemplate: async (id, payload) => {
    const res = await apiClient.put(`${ADMIN_TEMPLATES_PATH}/${id}`, {
      data: normalizeWorkflowRequestPayload(payload),
    });
    return res.data;
  },

  toggleAdminTemplateActive: async (id) => {
    const res = await apiClient.post(`${ADMIN_TEMPLATES_PATH}/${id}/toggle-active`);
    return res.data;
  },

  deleteAdminTemplate: async (id) => {
    const res = await apiClient.delete(`${ADMIN_TEMPLATES_PATH}/${id}`);
    return res.data;
  },

  syncAllAdminTemplates: async () => {
    const res = await apiClient.post(`${ADMIN_TEMPLATES_PATH}/sync-all`);
    return res.data;
  },

  getAdminTemplateFolders: async () => {
    const res = await apiClient.get(`${ADMIN_TEMPLATES_PATH}/folders`);
    return res.data;
  },

  getAdminTemplateFolderTree: async () => {
    const res = await apiClient.get(`${ADMIN_TEMPLATES_PATH}/folders/tree`);
    return res.data;
  },

  createAdminTemplateFolder: async ({ name, parentFolderId = null, displayOrder } = {}) => {
    const res = await apiClient.post(`${ADMIN_TEMPLATES_PATH}/folders`, {
      data: {
        name,
        parentFolderId: parentFolderId || null,
        ...(displayOrder !== undefined ? { displayOrder } : {}),
      },
    });
    return res.data;
  },

  updateAdminTemplateFolder: async (folderId, { name, parentFolderId = null, displayOrder } = {}) => {
    const res = await apiClient.put(`${ADMIN_TEMPLATES_PATH}/folders/${folderId}`, {
      data: {
        name,
        parentFolderId: parentFolderId || null,
        ...(displayOrder !== undefined ? { displayOrder } : {}),
      },
    });
    return res.data;
  },

  deleteAdminTemplateFolder: async (folderId, { reassignFolderId } = {}) => {
    const params = reassignFolderId ? { reassignFolderId } : {};
    const res = await apiClient.delete(`${ADMIN_TEMPLATES_PATH}/folders/${folderId}`, { params });
    return res.data;
  },

  // ─── Company-Scoped Folders ─────────────────────────────────────────────────

  getFolders: async ({ companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.get(`${BASE_PATH}/folders`, { params });
    return res.data;
  },

  createFolder: async (name, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.post(
      `${BASE_PATH}/folders`,
      { data: { name } },
      { params }
    );
    return res.data;
  },

  deleteFolder: async (folderName, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.delete(
      `${BASE_PATH}/folders/${encodeURIComponent(folderName)}`,
      { params }
    );
    return res.data;
  },

  updateWorkflowFolder: async (id, folderName, { companyId } = {}) => {
    const params = companyId ? { companyId } : {};
    const res = await apiClient.patch(
      `${BASE_PATH}/workflows/${id}/folder`,
      { data: { folderName } },
      { params }
    );
    return res.data;
  },
};

export default automationApi;
