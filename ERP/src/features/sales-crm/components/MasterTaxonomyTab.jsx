import React, { useState, useMemo } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  GitBranch,
  Globe,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  useGetCrmLeadSourcesQuery,
  useCreateCrmLeadSourceMutation,
  useUpdateCrmLeadSourceMutation,
  useDeleteCrmLeadSourceMutation,
  useGetCrmLeadStatusesQuery,
  useCreateCrmLeadStatusMutation,
  useUpdateCrmLeadStatusMutation,
  useDeleteCrmLeadStatusMutation,
  useGetCrmTagsQuery,
  useCreateCrmTagMutation,
  useDeleteCrmTagMutation,
} from '../../../api/sales-crm/crm.api';

const SOURCE_CATEGORIES = ['DIGITAL', 'INBOUND', 'MARKETPLACE', 'SALES', 'REFERRAL', 'OFFLINE', 'OTHER'];
const STATUS_CATEGORIES = ['OPEN', 'QUALIFIED', 'CONVERTED', 'UNQUALIFIED', 'RECYCLED'];
const COLOR_PALETTE = ['#3B82F6', '#F59E0B', '#10B981', '#6366F1', '#8B5CF6', '#EC4899', '#EF4444', '#6B7280'];

export function unwrapTaxonomyArray(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.content)) return res.data.content;
  if (Array.isArray(res?.content)) return res.content;
  return [];
}

export default function MasterTaxonomyTab({ companyId }) {
  const {
    data: sourcesRes,
    isLoading: isSourcesLoading,
    isError: isSourcesError,
    error: sourcesError,
    refetch: refetchSources,
  } = useGetCrmLeadSourcesQuery({ companyId, includeInactive: true });

  const {
    data: statusesRes,
    isLoading: isStatusesLoading,
    isError: isStatusesError,
    error: statusesError,
    refetch: refetchStatuses,
  } = useGetCrmLeadStatusesQuery(companyId);

  const {
    data: tagsRes,
    isLoading: isTagsLoading,
    isError: isTagsError,
    error: tagsError,
    refetch: refetchTags,
  } = useGetCrmTagsQuery(companyId);

  const [createSource, { isLoading: isCreatingSource }] = useCreateCrmLeadSourceMutation();
  const [updateSource] = useUpdateCrmLeadSourceMutation();
  const [deleteSource] = useDeleteCrmLeadSourceMutation();

  const [createStatus, { isLoading: isCreatingStatus }] = useCreateCrmLeadStatusMutation();
  const [updateStatus] = useUpdateCrmLeadStatusMutation();
  const [deleteStatus] = useDeleteCrmLeadStatusMutation();

  const [createTag, { isLoading: isCreatingTag }] = useCreateCrmTagMutation();
  const [deleteTag] = useDeleteCrmTagMutation();

  const [actionError, setActionError] = useState(null);

  // Lead Sources form state
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceCategory, setNewSourceCategory] = useState('DIGITAL');

  // Lead Statuses form state
  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusCategory, setNewStatusCategory] = useState('OPEN');
  const [newStatusColor, setNewStatusColor] = useState('#3B82F6');
  const [editingStatusId, setEditingStatusId] = useState(null);
  const [editingStatusName, setEditingStatusName] = useState('');
  const [editingStatusCategory, setEditingStatusCategory] = useState('OPEN');

  // Tags form state
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#6366F1');

  const sources = useMemo(() => {
    const arr = unwrapTaxonomyArray(sourcesRes);
    return Array.isArray(arr) ? arr : [];
  }, [sourcesRes]);

  const statuses = useMemo(() => {
    const arr = unwrapTaxonomyArray(statusesRes);
    return (Array.isArray(arr) ? [...arr] : []).sort(
      (a, b) => (a?.displayOrder ?? 0) - (b?.displayOrder ?? 0)
    );
  }, [statusesRes]);

  const tags = useMemo(() => {
    const arr = unwrapTaxonomyArray(tagsRes);
    return Array.isArray(arr) ? arr : [];
  }, [tagsRes]);

  const hasFetchError = isSourcesError || isStatusesError || isTagsError;
  const isInitialLoading = isSourcesLoading || isStatusesLoading || isTagsLoading;

  const handleRetryAll = () => {
    setActionError(null);
    refetchSources();
    refetchStatuses();
    refetchTags();
  };

  const handleAddSource = async (e) => {
    e.preventDefault();
    if (!newSourceName.trim()) return;
    try {
      setActionError(null);
      await createSource({
        companyId,
        data: {
          sourceName: newSourceName.trim(),
          sourceCategory: newSourceCategory,
          isActive: true,
        },
      }).unwrap();
      setNewSourceName('');
      refetchSources();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to add lead source.');
    }
  };

  const handleToggleSource = async (src) => {
    try {
      setActionError(null);
      await updateSource({
        id: src.id,
        companyId,
        data: { isActive: !src.isActive },
      }).unwrap();
      refetchSources();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to update lead source.');
    }
  };

  const handleDeleteSource = async (src) => {
    try {
      setActionError(null);
      await deleteSource({ id: src.id, companyId }).unwrap();
      refetchSources();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to delete lead source.');
    }
  };

  const handleAddStatus = async (e) => {
    e.preventDefault();
    if (!newStatusName.trim()) return;
    try {
      setActionError(null);
      await createStatus({
        companyId,
        data: {
          statusName: newStatusName.trim(),
          statusCategory: newStatusCategory,
          colorCode: newStatusColor,
          isActive: true,
        },
      }).unwrap();
      setNewStatusName('');
      refetchStatuses();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to add lead status.');
    }
  };

  const handleSaveStatusEdit = async (statusObj) => {
    if (!editingStatusName.trim()) return;
    try {
      setActionError(null);
      await updateStatus({
        id: statusObj.id,
        companyId,
        data: {
          statusName: editingStatusName.trim(),
          statusCategory: editingStatusCategory,
        },
      }).unwrap();
      setEditingStatusId(null);
      refetchStatuses();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to update lead status.');
    }
  };

  const handleDeleteStatus = async (statusObj) => {
    try {
      setActionError(null);
      await deleteStatus({ id: statusObj.id, companyId }).unwrap();
      refetchStatuses();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to delete lead status.');
    }
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    try {
      setActionError(null);
      await createTag({
        tagName: newTagName.trim(),
        colorCode: newTagColor,
        companyId,
      }).unwrap();
      setNewTagName('');
      refetchTags();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to create tag.');
    }
  };

  const handleDeleteTag = async (tagObj) => {
    try {
      setActionError(null);
      await deleteTag({ id: tagObj.id, companyId }).unwrap();
      refetchTags();
    } catch (err) {
      setActionError(err?.data?.message || err?.message || 'Failed to delete tag.');
    }
  };

  if (isInitialLoading) {
    return (
      <div className="bg-white dark:bg-[#161922] p-10 rounded-none border border-zinc-200 dark:border-[#2A2F3D] text-center text-xs text-zinc-500">
        Loading Master Taxonomy (Sources, Statuses &amp; Tags)...
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--color-surface)]">
      {hasFetchError && (
        <div className="m-4 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-400 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>
              {sourcesError?.data?.message ||
                statusesError?.data?.message ||
                tagsError?.data?.message ||
                'Failed to load CRM taxonomy configuration.'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRetryAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#161922] border border-rose-200 dark:border-rose-800 font-semibold hover:bg-rose-50"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {actionError && (
        <div className="mx-4 mt-4 p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 flex-1 min-h-0 items-stretch divide-y lg:divide-y-0 lg:divide-x divide-[var(--color-border)] dark:divide-[#2A2F3D]">
        {/* 1. Lead Sources Card */}
        <div className="bg-[var(--color-surface)] dark:bg-[#161922] p-4 sm:p-5 flex flex-col gap-4 min-h-0">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[var(--color-text-primary)] dark:text-white flex items-center gap-1.5">
                <Globe size={14} className="text-[var(--color-primary)]" />
                Lead Sources ({sources.length})
              </h2>
              <p className="text-[11px] text-[var(--color-text-muted)]">Acquisition channels &amp; integrations</p>
            </div>
          </div>

          <form onSubmit={handleAddSource} className="flex flex-col gap-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="New source (e.g. LinkedIn Ads)"
                value={newSourceName}
                onChange={(e) => setNewSourceName(e.target.value)}
                className="flex-1 min-w-0 h-9 px-3 text-xs rounded-lg border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1C202B] text-[var(--color-text-primary)] dark:text-white outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]/20"
              />
              <select
                value={newSourceCategory}
                onChange={(e) => setNewSourceCategory(e.target.value)}
                className="h-9 px-2.5 text-[11px] rounded-lg border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1C202B] text-[var(--color-text-primary)] dark:text-[#E6E8EE] outline-none focus:border-[var(--color-primary)]"
              >
                {SOURCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={isCreatingSource || !newSourceName.trim()}
              className="btn-primary h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold disabled:opacity-50"
            >
              <Plus size={13} />
              <span>{isCreatingSource ? 'Adding...' : 'Add Lead Source'}</span>
            </button>
          </form>

          <div className="divide-y divide-[var(--color-border)]/70 dark:divide-[#2A2F3D] flex-1 min-h-0 overflow-y-auto pr-1">
            {sources.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">No lead sources configured yet.</p>
            ) : (
              sources.map((src) => (
                <div key={src.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--color-text-primary)] dark:text-[#E6E8EE] truncate">
                      {src.sourceName}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--color-surface-2)] dark:bg-[#1C202B] text-[var(--color-text-muted)]">
                        {src.sourceCategory || 'DIGITAL'}
                      </span>
                      {!src.isActive && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--color-surface-3)] dark:bg-zinc-800 text-[var(--color-text-muted)]">
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleSource(src)}
                      title={src.isActive ? 'Deactivate source' : 'Activate source'}
                      className="p-1 text-zinc-500 hover:text-[var(--color-primary)] cursor-pointer"
                    >
                      {src.isActive ? (
                        <ToggleRight size={18} className="text-emerald-500" />
                      ) : (
                        <ToggleLeft size={18} className="text-zinc-400" />
                      )}
                    </button>
                    <div className="w-6 flex items-center justify-center">
                      {!src.isSystem && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSource(src)}
                          title="Delete source"
                          className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 2. Lead Statuses Card */}
        <div className="bg-[var(--color-surface)] dark:bg-[#161922] p-4 sm:p-5 flex flex-col gap-4 min-h-0">
          <div>
            <h2 className="text-sm font-bold text-[var(--color-text-primary)] dark:text-white flex items-center gap-1.5">
              <GitBranch size={14} className="text-[var(--color-primary)]" />
              Lead Statuses ({statuses.length})
            </h2>
            <p className="text-[11px] text-[var(--color-text-muted)]">Ordered lifecycle stages &amp; categories</p>
          </div>

          <form onSubmit={handleAddStatus} className="flex flex-col gap-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="New status (e.g. Demo Scheduled)"
                value={newStatusName}
                onChange={(e) => setNewStatusName(e.target.value)}
                className="flex-1 min-w-0 h-9 px-3 text-xs rounded-lg border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1C202B] text-[var(--color-text-primary)] dark:text-white outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]/20"
              />
              <select
                value={newStatusCategory}
                onChange={(e) => setNewStatusCategory(e.target.value)}
                className="h-9 px-2.5 text-[11px] rounded-lg border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1C202B] text-[var(--color-text-primary)] dark:text-[#E6E8EE] outline-none focus:border-[var(--color-primary)]"
              >
                {STATUS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewStatusColor(c)}
                    className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                      newStatusColor === c ? 'ring-2 ring-[var(--color-primary)] ring-offset-1 border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={isCreatingStatus || !newStatusName.trim()}
                className="btn-primary h-8 inline-flex items-center gap-1 px-3 rounded-lg text-xs font-semibold whitespace-nowrap disabled:opacity-50"
              >
                <Plus size={12} />
                <span>{isCreatingStatus ? 'Adding...' : 'Add Status'}</span>
              </button>
            </div>
          </form>

          <div className="divide-y divide-[var(--color-border)]/70 dark:divide-[#2A2F3D] flex-1 min-h-0 overflow-y-auto pr-1">
            {statuses.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">No lead statuses configured yet.</p>
            ) : (
              statuses.map((s) => {
                const isEditing = editingStatusId === s.id;
                const categoryLabel = s.statusCategory || s.category || 'OPEN';
                return (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingStatusName}
                          onChange={(e) => setEditingStatusName(e.target.value)}
                          className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1C202B]"
                        />
                        <select
                          value={editingStatusCategory}
                          onChange={(e) => setEditingStatusCategory(e.target.value)}
                          className="px-1.5 py-1 text-[10px] rounded border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1C202B]"
                        >
                          {STATUS_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleSaveStatusEdit(s)}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                        >
                          <Check size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingStatusId(null)}
                          className="p-1 text-zinc-400 hover:bg-zinc-100 rounded cursor-pointer"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-mono text-[var(--color-text-muted)] w-4 shrink-0">
                            {s.displayOrder ?? '-'}
                          </span>
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: s.colorCode || '#3B82F6' }}
                          />
                          <span className="font-semibold text-[var(--color-text-primary)] dark:text-[#E6E8EE] truncate">
                            {s.statusName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--color-surface-2)] dark:bg-[#1C202B] text-[var(--color-text-muted)] uppercase">
                            {categoryLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStatusId(s.id);
                              setEditingStatusName(s.statusName || '');
                              setEditingStatusCategory(categoryLabel);
                            }}
                            title="Edit status"
                            className="p-1 text-zinc-400 hover:text-[var(--color-primary)] cursor-pointer"
                          >
                            <Edit2 size={12} />
                          </button>
                          <div className="w-5 flex items-center justify-center">
                            {!s.isDefault && (
                              <button
                                type="button"
                                onClick={() => handleDeleteStatus(s)}
                                title="Delete status"
                                className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 3. CRM Tags Card */}
        <div className="bg-[var(--color-surface)] dark:bg-[#161922] p-4 sm:p-5 flex flex-col gap-4 min-h-0">
          <div>
            <h2 className="text-sm font-bold text-[var(--color-text-primary)] dark:text-white flex items-center gap-1.5">
              <Tag size={14} className="text-[var(--color-primary)]" />
              CRM Tags ({tags.length})
            </h2>
            <p className="text-[11px] text-[var(--color-text-muted)]">Reusable classification badges</p>
          </div>

          <form onSubmit={handleAddTag} className="flex flex-col gap-2.5">
            <input
              type="text"
              placeholder="New tag (e.g. VIP-Account)"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              className="w-full h-9 px-3 text-xs rounded-lg border border-[var(--color-border)] dark:border-[#2A2F3D] bg-[var(--color-surface)] dark:bg-[#1C202B] text-[var(--color-text-primary)] dark:text-white outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]/20"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewTagColor(c)}
                    className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                      newTagColor === c ? 'ring-2 ring-[var(--color-primary)] ring-offset-1 border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={isCreatingTag || !newTagName.trim()}
                className="btn-primary h-8 inline-flex items-center gap-1 px-3 rounded-lg text-xs font-semibold whitespace-nowrap disabled:opacity-50"
              >
                <Plus size={12} />
                <span>{isCreatingTag ? 'Adding...' : 'Add Tag'}</span>
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-2 pt-1 content-start flex-1">
            {tags.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">No custom tags created yet.</p>
            ) : (
              tags.map((tg) => (
                <span
                  key={tg.id}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 shadow-sm"
                  style={{ backgroundColor: tg.colorCode || '#6366F1' }}
                >
                  <Tag size={11} />
                  <span>{tg.tagName}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteTag(tg)}
                    title="Delete tag"
                    className="hover:bg-black/20 rounded-full p-0.5"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
