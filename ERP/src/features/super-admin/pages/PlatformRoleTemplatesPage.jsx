import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  RefreshCw,
  Edit2,
  Trash2,
  Power,
  CheckCircle2,
  GitBranch,
  X,
  Search,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { confirmDialog } from '../../../utils/confirmDialog';
import { useRBAC } from '../../../utils/rbac';
import PageHeader from '../../../components/common/PageHeader';
import Button from '../../../components/common/Button';
import CustomSelect from '../../../components/common/CustomSelect';
import roleTemplatesApi from '../api/roleTemplatesApi';

export default function PlatformRoleTemplatesPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { isSuperAdmin } = useRBAC();
  const isSuperAdminGlobal = isSuperAdmin && location.pathname.startsWith('/super-admin');

  const [templates, setTemplates] = useState([]);
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncSummary, setSyncSummary] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentTemplateId, setParentTemplateId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState(new Set());
  const [permSearch, setPermSearch] = useState('');

  // Inline "+ New Permission" state inside Role Template modal
  const [isNewPermOpen, setIsNewPermOpen] = useState(false);
  const [newPermModule, setNewPermModule] = useState('ACCOUNT');
  const [newPermFeature, setNewPermFeature] = useState('');
  const [newPermActions, setNewPermActions] = useState(() => new Set(['READ']));
  const [newPermDesc, setNewPermDesc] = useState('');
  const [creatingPerm, setCreatingPerm] = useState(false);
  const [newPermError, setNewPermError] = useState(null);

  const STANDARD_ACTIONS = ['READ', 'WRITE', 'CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'EXPORT'];

  const moduleOptions = useMemo(() => {
    const base = new Set(['CORE', 'SSO', 'ACCOUNT', 'SALES', 'CRM', 'INVENTORY', 'PURCHASE', 'MANUFACTURING', 'HRMS', 'WORKFLOW']);
    for (const fp of availablePermissions) {
      if (fp.moduleName) base.add(String(fp.moduleName).toUpperCase());
    }
    return Array.from(base).sort().map((m) => ({ value: m, label: m }));
  }, [availablePermissions]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tplRes, permRes] = await Promise.all([
        roleTemplatesApi.list(),
        roleTemplatesApi.listPermissions(),
      ]);
      setTemplates(Array.isArray(tplRes) ? tplRes : []);
      setAvailablePermissions(Array.isArray(permRes) ? permRes : []);
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to load system role templates.',
        })
      );
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    if (isSuperAdminGlobal) {
      loadData();
    }
  }, [isSuperAdminGlobal, loadData]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (t) =>
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.templateKey || '').toLowerCase().includes(q) ||
        String(t.parentTemplateName || '').toLowerCase().includes(q) ||
        String(t.description || '').toLowerCase().includes(q)
    );
  }, [templates, searchQuery]);

  // Group available permissions by moduleName -> featureCode
  const permissionsByModule = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    const grouped = new Map();
    for (const fp of availablePermissions) {
      const mod = fp.moduleName || 'CORE';
      const code = fp.permissionCode || '';
      const featName = fp.featureName || fp.featureCode || '';
      if (q && !mod.toLowerCase().includes(q) && !code.toLowerCase().includes(q) && !featName.toLowerCase().includes(q)) {
        continue;
      }
      if (!grouped.has(mod)) grouped.set(mod, []);
      grouped.get(mod).push(fp);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [availablePermissions, permSearch]);

  // Exclude self and descendants when selecting parent template to prevent cycles in UI
  const parentOptions = useMemo(() => {
    const excluded = new Set();
    if (editingTemplate?.id) {
      excluded.add(editingTemplate.id);
      const queue = [editingTemplate.id];
      while (queue.length > 0) {
        const curr = queue.shift();
        for (const t of templates) {
          if (t.parentTemplateId === curr && !excluded.has(t.id)) {
            excluded.add(t.id);
            queue.push(t.id);
          }
        }
      }
    }
    return [
      { value: '', label: 'None (Top-Level Role)' },
      ...templates
        .filter((t) => !excluded.has(t.id))
        .map((t) => ({
          value: t.id,
          label: t.name,
        })),
    ];
  }, [templates, editingTemplate]);

  const openCreateModal = () => {
    setEditingTemplate(null);
    setName('');
    setDescription('');
    setParentTemplateId('');
    setIsActive(true);
    setSelectedPermissionIds(new Set());
    setPermSearch('');
    setIsNewPermOpen(false);
    setNewPermError(null);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (tpl) => {
    setEditingTemplate(tpl);
    setName(tpl.name || '');
    setDescription(tpl.description || '');
    setParentTemplateId(tpl.parentTemplateId || '');
    setIsActive(Boolean(tpl.isActive));
    setSelectedPermissionIds(new Set(tpl.permissionIds || []));
    setPermSearch('');
    setIsNewPermOpen(false);
    setNewPermError(null);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openInlineNewPerm = (prefillText = '') => {
    const cleaned = String(prefillText || '').trim().toUpperCase();
    if (cleaned.includes(':')) {
      const [feat, act] = cleaned.split(':', 2);
      setNewPermFeature(feat.replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$|(?<=_)_/g, ''));
      setNewPermActions(new Set(act ? [act.replace(/[^A-Z0-9]+/g, '_')] : ['READ']));
    } else if (cleaned) {
      setNewPermFeature(cleaned.replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, ''));
      setNewPermActions(new Set(['READ']));
    } else {
      setNewPermFeature('');
      setNewPermActions(new Set(['READ']));
    }
    setNewPermDesc('');
    setNewPermError(null);
    setIsNewPermOpen(true);
  };

  const handleToggleNewPermAction = (action) => {
    setNewPermActions((prev) => {
      const next = new Set(prev);
      if (next.has(action)) next.delete(action);
      else next.add(action);
      return next;
    });
  };

  const handleCreateNewPermission = async () => {
    const normalizedFeature = newPermFeature.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!normalizedFeature) {
      setNewPermError('Feature code is required (e.g. PROFORMA_INVOICES).');
      return;
    }
    if (newPermActions.size === 0) {
      setNewPermError('Select at least one action.');
      return;
    }
    setCreatingPerm(true);
    setNewPermError(null);
    try {
      const createdList = await roleTemplatesApi.createPermission({
        moduleCode: newPermModule,
        featureCode: normalizedFeature,
        actions: Array.from(newPermActions),
        description: newPermDesc.trim() || undefined,
      });
      const createdItems = Array.isArray(createdList) ? createdList : createdList ? [createdList] : [];
      if (createdItems.length > 0) {
        setAvailablePermissions((prev) => {
          const byId = new Map(prev.map((p) => [p.id, p]));
          for (const item of createdItems) {
            if (item?.id) byId.set(item.id, item);
          }
          return Array.from(byId.values());
        });
        setSelectedPermissionIds((prev) => {
          const next = new Set(prev);
          for (const item of createdItems) {
            if (item?.id) next.add(item.id);
          }
          return next;
        });
      }
      setIsNewPermOpen(false);
      setPermSearch('');
      dispatch(
        addAlert({
          type: 'success',
          message: `Added ${createdItems.length} permission(s) for ${normalizedFeature} and selected them.`,
        })
      );
    } catch (err) {
      setNewPermError(err?.response?.data?.message || err?.message || 'Failed to create permission.');
    } finally {
      setCreatingPerm(false);
    }
  };

  const handleTogglePermission = (permId) => {
    setSelectedPermissionIds((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const handleToggleModulePermissions = (perms) => {
    setSelectedPermissionIds((prev) => {
      const next = new Set(prev);
      const allSelected = perms.every((p) => next.has(p.id));
      for (const p of perms) {
        if (allSelected) next.delete(p.id);
        else next.add(p.id);
      }
      return next;
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Role name/code is required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
        templateKey: name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
        description: description.trim(),
        parentTemplateId: parentTemplateId || null,
        isActive,
        permissionIds: Array.from(selectedPermissionIds),
      };
      if (editingTemplate?.id) {
        await roleTemplatesApi.update(editingTemplate.id, payload);
        dispatch(addAlert({ type: 'success', message: `Updated role template "${payload.name}".` }));
      } else {
        await roleTemplatesApi.create(payload);
        dispatch(addAlert({ type: 'success', message: `Created role template "${payload.name}".` }));
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err?.response?.data?.message || err?.message || 'Failed to save role template.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (tpl) => {
    try {
      const updated = await roleTemplatesApi.toggleActive(tpl.id);
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? updated : t)));
      dispatch(
        addAlert({
          type: 'success',
          message: `Role template "${tpl.name}" is now ${updated.isActive ? 'ACTIVE' : 'INACTIVE'}.`,
        })
      );
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to update status.',
        })
      );
    }
  };

  const handleDelete = async (tpl) => {
    const confirmed = await confirmDialog({
      title: `Delete Role Template "${tpl.name}"?`,
      message: `Are you sure you want to remove "${tpl.name}" from System Default Role Templates?`,
      details: 'Existing company roles already cloned from this template will remain intact.',
      confirmLabel: 'Delete Template',
      cancelLabel: 'Cancel',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await roleTemplatesApi.remove(tpl.id);
      setTemplates((prev) => prev.filter((t) => t.id !== tpl.id));
      dispatch(addAlert({ type: 'success', message: `Deleted role template "${tpl.name}".` }));
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to delete role template.',
        })
      );
    }
  };

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const res = await roleTemplatesApi.syncAll();
      setSyncSummary(res);
      dispatch(
        addAlert({
          type: 'success',
          message: `Synced ${res?.templatesEvaluated ?? 0} role templates across ${res?.companiesTargeted ?? 0} company/companies.`,
        })
      );
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Sync to all companies failed.',
        })
      );
    } finally {
      setSyncing(false);
    }
  };

  if (!isSuperAdminGlobal) {
    return (
      <div className="p-8 text-center bg-white dark:bg-[#161922] rounded-none border border-zinc-100 dark:border-[#2A2F3D] m-6">
        <h2 className="text-xl font-semibold text-zinc-800 dark:text-[#E6E8EE]">Access Denied</h2>
        <p className="text-zinc-500 dark:text-[#A0A6B5] mt-2">
          You do not have permission to manage platform role templates.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-7.5rem)] bg-[var(--color-bg-base)] dark:bg-[var(--color-bg-base)]">
      <PageHeader
        title="Role Templates"
        description="Manage global System Default Role Templates, parent-child approval hierarchies, and baseline permissions."
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            icon={RefreshCw}
            loading={syncing}
            disabled={syncing}
            onClick={handleSyncAll}
          >
            {syncing ? 'Syncing Companies...' : 'Sync to All Companies'}
          </Button>
          <Button type="button" variant="primary" size="md" icon={Plus} onClick={openCreateModal}>
            New Role Template
          </Button>
        </div>
      </PageHeader>

      <div className="flex-1 flex flex-col p-0 p-0 space-y-0">
        {syncSummary && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-xs text-emerald-800 dark:text-emerald-200">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Evaluated <strong>{syncSummary.templatesEvaluated}</strong> template(s) across{' '}
                <strong>{syncSummary.companiesTargeted}</strong> company/companies — Roles created:{' '}
                <strong>{syncSummary.rolesCreated}</strong>, Hierarchies linked:{' '}
                <strong>{syncSummary.hierarchiesUpdated}</strong>, Permissions assigned:{' '}
                <strong>{syncSummary.permissionsAssigned}</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSyncSummary(null)}
              className="text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Search Toolbar */}
        <div className="flex items-center justify-between gap-3 bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] rounded-none p-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role templates or parent roles..."
              className="w-full h-8 pl-8 pr-3 text-xs bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-zinc-900 dark:text-[#E6E8EE] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
          </div>
          <span className="text-xs text-zinc-500 dark:text-[#A0A6B5] font-medium">
            {filteredTemplates.length} template{filteredTemplates.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Templates Table */}
        <div className="flex-1 flex flex-col bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] rounded-none overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-zinc-500 dark:text-[#A0A6B5]">
              Loading system role templates...
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-500 dark:text-[#A0A6B5]">
              No system role templates found.
            </div>
          ) : (
            <>
            {/* Mobile Card View (< 640px) */}
            <div className="sm:hidden divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
              {filteredTemplates.map((tpl) => (
                <div key={tpl.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-zinc-600 dark:text-[#A0A6B5] shrink-0" />
                        <span className="font-mono font-bold text-sm text-zinc-900 dark:text-[#E6E8EE]">
                          {tpl.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-100 dark:bg-[#222736] text-zinc-600 dark:text-[#A0A6B5] whitespace-nowrap">
                          System Default
                        </span>
                      </div>
                      {tpl.description && (
                        <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mt-1.5 leading-relaxed">
                          {tpl.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(tpl)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer shrink-0 ${
                        tpl.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/50'
                          : 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                      }`}
                    >
                      <Power className="w-2.5 h-2.5" />
                      {tpl.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {tpl.parentTemplateName ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50">
                        <GitBranch className="w-3 h-3" />
                        {tpl.parentTemplateName}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md font-medium bg-zinc-100 dark:bg-[#222736] text-zinc-500 dark:text-[#A0A6B5]">
                        Top-Level
                      </span>
                    )}
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full font-semibold bg-zinc-100 dark:bg-[#222736] text-zinc-800 dark:text-[#E6E8EE]">
                      {tpl.permissionCount ?? 0} permissions
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-[#2A2F3D]/60">
                    <button
                      type="button"
                      onClick={() => openEditModal(tpl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-[#2A2F3D] text-xs font-medium text-zinc-700 dark:text-[#E6E8EE] hover:bg-zinc-100 dark:hover:bg-[#222736] cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      Edit
                    </button>
                    {tpl.templateKey !== 'OWNER' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(tpl)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop & Tablet Table View (>= 640px) */}
            <div className="hidden sm:block overflow-x-auto touch-scroll">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-[#1D212C] text-[11px] uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] border-b border-zinc-200 dark:border-[#2A2F3D]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Role Code / Name</th>
                    <th className="px-4 py-3 font-semibold">Parent Role (Hierarchy)</th>
                    <th className="px-4 py-3 font-semibold">Default Permissions</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                  {filteredTemplates.map((tpl) => (
                    <tr
                      key={tpl.id}
                      className="hover:bg-zinc-50/70 dark:hover:bg-[#1D212C]/60 transition-colors"
                    >
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-zinc-600 dark:text-[#A0A6B5] shrink-0" />
                          <span className="font-mono font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                            {tpl.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-100 dark:bg-[#222736] text-zinc-600 dark:text-[#A0A6B5]">
                            System Default
                          </span>
                        </div>
                        {tpl.description && (
                          <p className="text-[11px] text-zinc-500 dark:text-[#A0A6B5] mt-1 max-w-md">
                            {tpl.description}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top">
                        {tpl.parentTemplateName ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50">
                            <GitBranch className="w-3 h-3" />
                            {tpl.parentTemplateName}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-[#222736] text-zinc-500 dark:text-[#A0A6B5]">
                            Top-Level
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 dark:bg-[#222736] text-zinc-800 dark:text-[#E6E8EE]">
                            {tpl.permissionCount ?? 0} permissions
                          </span>
                          {(tpl.permissionCodes || []).slice(0, 3).map((code) => (
                            <span
                              key={code}
                              className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] text-zinc-600 dark:text-[#A0A6B5]"
                            >
                              {code}
                            </span>
                          ))}
                          {(tpl.permissionCodes || []).length > 3 && (
                            <span className="text-[10px] text-zinc-400">
                              +{tpl.permissionCodes.length - 3} more
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(tpl)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                            tpl.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/50'
                              : 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {tpl.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </button>
                      </td>

                      <td className="px-4 py-3 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(tpl)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-[#2A2F3D] text-zinc-700 dark:text-[#E6E8EE] hover:bg-zinc-100 dark:hover:bg-[#222736] font-medium cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            Edit
                          </button>
                          {tpl.templateKey !== 'OWNER' && (
                            <button
                              type="button"
                              onClick={() => handleDelete(tpl)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] rounded-none flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#2A2F3D] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE]">
                  {editingTemplate ? `Edit Role Template: ${editingTemplate.name}` : 'Create System Role Template'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mt-0.5">
                  Configure role code, parent hierarchy, and default feature permissions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#222736] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-xs text-rose-600 dark:text-rose-400">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-[#E6E8EE]">
                    Role Code / Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., SALES_MANAGER"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono uppercase bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-zinc-900 dark:text-[#E6E8EE] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-[#E6E8EE]">
                    Parent Role Template
                  </label>
                  <CustomSelect
                    value={parentTemplateId}
                    onChange={(e) => setParentTemplateId(e.target.value)}
                    options={parentOptions}
                    buttonClassName="w-full h-9 px-3 text-xs rounded-lg bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D]"
                    aria-label="Parent Role Template"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-[#E6E8EE]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe this role's responsibilities and approval scope..."
                  className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-zinc-900 dark:text-[#E6E8EE] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                />
              </div>

              {/* Permissions Matrix */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-800 dark:text-[#E6E8EE]">
                    Default Feature Permissions ({selectedPermissionIds.size} selected)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={permSearch}
                      onChange={(e) => setPermSearch(e.target.value)}
                      placeholder="Filter permissions..."
                      className="h-7 px-2.5 text-[11px] bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-md text-zinc-800 dark:text-[#E6E8EE]"
                    />
                    <button
                      type="button"
                      onClick={() => (isNewPermOpen ? setIsNewPermOpen(false) : openInlineNewPerm(permSearch))}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-[11px] font-semibold bg-zinc-900 text-white dark:bg-[#4C8DFF] dark:text-white hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Permission</span>
                    </button>
                  </div>
                </div>

                {isNewPermOpen && (
                  <div className="p-3 bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 dark:text-[#E6E8EE]">
                        Create New Feature Permission
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsNewPermOpen(false)}
                        className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {newPermError && (
                      <div className="p-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded text-[11px] text-rose-600 dark:text-rose-400">
                        {newPermError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-zinc-600 dark:text-[#A0A6B5]">
                          Module
                        </label>
                        <CustomSelect
                          value={newPermModule}
                          onChange={(e) => setNewPermModule(e.target.value)}
                          options={moduleOptions}
                          buttonClassName="w-full h-8 px-2.5 text-xs rounded-md bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D]"
                          aria-label="Permission Module"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-zinc-600 dark:text-[#A0A6B5]">
                          Feature Code <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newPermFeature}
                          onChange={(e) =>
                            setNewPermFeature(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))
                          }
                          placeholder="e.g., PROFORMA_INVOICES"
                          className="w-full h-8 px-2.5 text-xs font-mono uppercase bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] rounded-md text-zinc-900 dark:text-[#E6E8EE] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-[#A0A6B5]">
                        Actions (select one or more)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {STANDARD_ACTIONS.map((act) => {
                          const active = newPermActions.has(act);
                          return (
                            <button
                              key={act}
                              type="button"
                              onClick={() => handleToggleNewPermAction(act)}
                              className={`px-2 py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-[#4C8DFF] dark:border-[#4C8DFF]'
                                  : 'bg-white dark:bg-[#161922] text-zinc-600 dark:text-[#A0A6B5] border-zinc-200 dark:border-[#2A2F3D] hover:border-zinc-400'
                              }`}
                            >
                              {act}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button type="button" variant="secondary" size="sm" onClick={() => setIsNewPermOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        loading={creatingPerm}
                        disabled={creatingPerm}
                        onClick={handleCreateNewPermission}
                      >
                        {creatingPerm ? 'Adding...' : 'Save & Select Permission'}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="max-h-64 overflow-y-auto border border-zinc-200 dark:border-[#2A2F3D] rounded-lg divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                  {permissionsByModule.length === 0 ? (
                    <div className="p-6 text-center space-y-2">
                      <p className="text-xs text-zinc-500 dark:text-[#A0A6B5]">
                        No permissions match &ldquo;{permSearch}&rdquo;.
                      </p>
                      {permSearch.trim() && (
                        <button
                          type="button"
                          onClick={() => openInlineNewPerm(permSearch)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#4C8DFF] hover:opacity-90 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Create permission &ldquo;{permSearch.trim().toUpperCase()}&rdquo;</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    permissionsByModule.map(([modName, perms]) => {
                    const allChecked = perms.every((p) => selectedPermissionIds.has(p.id));
                    return (
                      <div key={modName} className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-[#A0A6B5]">
                            {modName}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleModulePermissions(perms)}
                            className="text-[11px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                          >
                            {allChecked ? 'Unselect All' : 'Select All'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {perms.map((fp) => (
                            <label
                              key={fp.id}
                              className="flex items-center gap-2 px-2 py-1 rounded hover:bg-zinc-50 dark:hover:bg-[#1D212C] cursor-pointer text-[11px]"
                            >
                              <input
                                type="checkbox"
                                checked={selectedPermissionIds.has(fp.id)}
                                onChange={() => handleTogglePermission(fp.id)}
                                className="rounded border-zinc-300 dark:border-[#2A2F3D]"
                              />
                              <span className="font-mono text-zinc-700 dark:text-[#E6E8EE] truncate">
                                {fp.permissionCode}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-[#2A2F3D] flex justify-end gap-2">
                <Button type="button" variant="secondary" size="md" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" loading={saving} disabled={saving}>
                  {saving ? 'Saving...' : editingTemplate ? 'Save Changes' : 'Create Template'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
