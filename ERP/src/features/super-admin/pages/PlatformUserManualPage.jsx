import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Edit3,
  Eye,
  FilePlus,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Columns,
} from 'lucide-react';
import PageHeader from '../../../components/common/PageHeader';
import MarkdownRenderer from '../../../components/common/MarkdownRenderer';
import confirmDialog from '../../../utils/confirmDialog';
import userManualApi from '../api/userManualApi';

function findFileInTree(folders, fileId) {
  for (const folder of folders || []) {
    const match = (folder.files || []).find((f) => f.id === fileId);
    if (match) return { file: match, folder };
    const nested = findFileInTree(folder.children || [], fileId);
    if (nested) return nested;
  }
  return null;
}

function findFirstFile(folders) {
  for (const folder of folders || []) {
    if (folder.files && folder.files.length > 0) {
      return { file: folder.files[0], folder };
    }
    const nested = findFirstFile(folder.children || []);
    if (nested) return nested;
  }
  return null;
}

function filterTree(folders, query) {
  if (!query.trim()) return folders || [];
  const q = query.trim().toLowerCase();
  const result = [];
  for (const folder of folders || []) {
    const folderMatch = folder.name?.toLowerCase().includes(q);
    const matchingFiles = (folder.files || []).filter(
      (f) => f.title?.toLowerCase().includes(q) || f.summary?.toLowerCase().includes(q)
    );
    const matchingChildren = filterTree(folder.children || [], query);
    if (folderMatch || matchingFiles.length > 0 || matchingChildren.length > 0) {
      result.push({
        ...folder,
        files: folderMatch ? folder.files : matchingFiles,
        children: matchingChildren,
      });
    }
  }
  return result;
}

export default function PlatformUserManualPage() {
  const [tree, setTree] = useState({ folders: [], totalFolders: 0, totalFiles: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState({});
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [selectedFileId, setSelectedFileId] = useState(null);

  // Editor state
  const [editorMode, setEditorMode] = useState('split'); // 'edit' | 'split' | 'preview'
  const [draftFile, setDraftFile] = useState(null);
  const [savingFile, setSavingFile] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  // Sync state
  const [syncing, setSyncing] = useState(false);
  const [syncBanner, setSyncBanner] = useState(null);

  // Folder modal state
  const [folderModal, setFolderModal] = useState(null); // { mode: 'create' | 'rename', parentId, folder }
  const [folderNameInput, setFolderNameInput] = useState('');
  const [folderDescInput, setFolderDescInput] = useState('');
  const [folderSubmitting, setFolderSubmitting] = useState(false);

  const loadTree = useCallback(async (preserveSelection = true) => {
    setLoading(true);
    setError(null);
    try {
      const data = await userManualApi.getPlatformTree();
      const folders = Array.isArray(data?.folders) ? data.folders : [];
      setTree({
        folders,
        totalFolders: data?.totalFolders ?? folders.length,
        totalFiles: data?.totalFiles ?? 0,
      });

      setExpandedFolders((prev) => {
        if (Object.keys(prev).length > 0 && preserveSelection) return prev;
        const init = {};
        folders.forEach((f) => {
          init[f.id] = true;
        });
        return init;
      });

      if (preserveSelection && selectedFileId) {
        const found = findFileInTree(folders, selectedFileId);
        if (found) {
          setDraftFile({ ...found.file });
          setSelectedFolderId(found.folder.id);
          return;
        }
      }
      const first = findFirstFile(folders);
      if (first) {
        setSelectedFileId(first.file.id);
        setSelectedFolderId(first.folder.id);
        setDraftFile({ ...first.file });
      } else if (folders.length > 0) {
        setSelectedFolderId(folders[0].id);
        setSelectedFileId(null);
        setDraftFile(null);
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load user manual tree');
    } finally {
      setLoading(false);
    }
  }, [selectedFileId]);

  useEffect(() => {
    loadTree(false);
  }, []);

  const filteredFolders = useMemo(() => filterTree(tree.folders, searchQuery), [tree.folders, searchQuery]);

  const handleSelectFile = (file, folder) => {
    setSelectedFileId(file.id);
    setSelectedFolderId(folder.id);
    setDraftFile({ ...file });
    setSaveMessage(null);
  };

  const toggleFolderExpand = (folderId) => {
    setExpandedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const openCreateFolderModal = (parentId = null) => {
    setFolderModal({ mode: 'create', parentId, folder: null });
    setFolderNameInput('');
    setFolderDescInput('');
  };

  const openRenameFolderModal = (folder) => {
    setFolderModal({ mode: 'rename', parentId: folder.parentId || null, folder });
    setFolderNameInput(folder.name || '');
    setFolderDescInput(folder.description || '');
  };

  const handleSaveFolderModal = async (e) => {
    e.preventDefault();
    if (!folderNameInput.trim()) return;
    setFolderSubmitting(true);
    setError(null);
    try {
      if (folderModal.mode === 'create') {
        const created = await userManualApi.createFolder({
          name: folderNameInput.trim(),
          description: folderDescInput.trim(),
          parentId: folderModal.parentId || null,
          isPublished: true,
        });
        if (folderModal.parentId) {
          setExpandedFolders((prev) => ({ ...prev, [folderModal.parentId]: true, [created.id]: true }));
        }
        setSelectedFolderId(created.id);
      } else if (folderModal.folder) {
        await userManualApi.updateFolder(folderModal.folder.id, {
          name: folderNameInput.trim(),
          description: folderDescInput.trim(),
        });
      }
      setFolderModal(null);
      await loadTree(true);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save folder');
    } finally {
      setFolderSubmitting(false);
    }
  };

  const handleDeleteFolder = async (folder) => {
    const hasContents = (folder.children?.length || 0) > 0 || (folder.files?.length || 0) > 0;
    const confirmed = await confirmDialog({
      title: 'Delete Manual Folder',
      message: hasContents
        ? `Folder "${folder.name}" contains sub-folders or manual files. Delete folder and all its contents?`
        : `Delete empty folder "${folder.name}"?`,
      info: hasContents ? 'All nested sub-folders and manual pages inside this folder will also be removed.' : null,
      isDestructive: true,
      confirmLabel: 'Yes, Delete',
      cancelLabel: 'Cancel',
    });
    if (!confirmed) return;
    setError(null);
    try {
      await userManualApi.deleteFolder(folder.id, hasContents);
      if (selectedFolderId === folder.id) {
        setSelectedFolderId(null);
        setSelectedFileId(null);
        setDraftFile(null);
      }
      await loadTree(false);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to delete folder');
    }
  };

  const handleCreateFile = async (targetFolderId) => {
    const folderId = targetFolderId || selectedFolderId || tree.folders[0]?.id;
    if (!folderId) {
      setError('Create a module folder first before adding a manual file.');
      return;
    }
    setError(null);
    try {
      const created = await userManualApi.createFile({
        folderId,
        title: 'Untitled Manual Page',
        summary: 'Step-by-step guide and system defaults',
        contentMarkdown: '# New Manual Page\n\n## Overview\nDescribe this workflow...\n',
        modulePath: '',
        sortOrder: 10,
        status: 'PUBLISHED',
      });
      setExpandedFolders((prev) => ({ ...prev, [folderId]: true }));
      setSelectedFolderId(folderId);
      setSelectedFileId(created.id);
      setDraftFile({ ...created });
      await loadTree(true);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to create manual file');
    }
  };

  const handleSaveFile = async () => {
    if (!draftFile?.id) return;
    setSavingFile(true);
    setError(null);
    setSaveMessage(null);
    try {
      const updated = await userManualApi.updateFile(draftFile.id, {
        folderId: draftFile.folderId,
        title: draftFile.title,
        summary: draftFile.summary,
        contentMarkdown: draftFile.contentMarkdown,
        modulePath: draftFile.modulePath,
        sortOrder: Number(draftFile.sortOrder) || 0,
        status: draftFile.status || 'PUBLISHED',
      });
      setDraftFile({ ...updated });
      setSaveMessage('Manual file saved.');
      await loadTree(true);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save manual file');
    } finally {
      setSavingFile(false);
    }
  };

  const handleDeleteFile = async () => {
    if (!draftFile?.id) return;
    const confirmed = await confirmDialog({
      title: 'Delete Manual File',
      message: `Are you sure you want to delete "${draftFile.title}"?`,
      isDestructive: true,
      confirmLabel: 'Yes, Delete',
      cancelLabel: 'Cancel',
    });
    if (!confirmed) return;
    setError(null);
    try {
      await userManualApi.deleteFile(draftFile.id);
      setSelectedFileId(null);
      setDraftFile(null);
      await loadTree(false);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to delete manual file');
    }
  };

  const handleSyncAllCompanies = async () => {
    setSyncing(true);
    setError(null);
    setSyncBanner(null);
    try {
      const result = await userManualApi.syncAllCompanies(true);
      setSyncBanner(result);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Sync to All Companies failed');
    } finally {
      setSyncing(false);
    }
  };

  const renderFolderNode = (folder, depth = 0) => {
    const isExpanded = Boolean(expandedFolders[folder.id]) || Boolean(searchQuery.trim());
    const isSelectedFolder = selectedFolderId === folder.id;
    const childCount = (folder.children?.length || 0) + (folder.files?.length || 0);

    return (
      <div key={folder.id} className="select-none">
        <div
          className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 group flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg cursor-pointer text-xs transition-colors ${
            isSelectedFolder
              ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] font-semibold'
              : 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-2)]'
          }`}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          onClick={() => {
            setSelectedFolderId(folder.id);
            toggleFolderExpand(folder.id);
          }}
         role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (() => {
            setSelectedFolderId(folder.id);
            toggleFolderExpand(folder.id);
          })(e); } }}>
          <div className="flex items-center gap-1.5 min-w-0">
            {isExpanded ? <ChevronDown size={13} className="shrink-0" /> : <ChevronRight size={13} className="shrink-0" />}
            {isExpanded ? <FolderOpen size={14} className="shrink-0 text-[var(--color-primary)]" /> : <Folder size={14} className="shrink-0 text-[var(--color-text-muted)]" />}
            <span className="truncate">{folder.name}</span>
            <span className="text-[10px] text-[var(--color-text-muted)] font-mono">({childCount})</span>
          </div>
          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => openCreateFolderModal(folder.id)}
              className="p-1 rounded hover:bg-[var(--color-surface-3)] text-[var(--color-text-secondary)]"
              title="Add Sub-folder"
            >
              <FolderPlus size={12} />
            </button>
            <button
              type="button"
              onClick={() => handleCreateFile(folder.id)}
              className="p-1 rounded hover:bg-[var(--color-surface-3)] text-[var(--color-text-secondary)]"
              title="Add Manual File"
            >
              <FilePlus size={12} />
            </button>
            <button
              type="button"
              onClick={() => openRenameFolderModal(folder)}
              className="p-1 rounded hover:bg-[var(--color-surface-3)] text-[var(--color-text-secondary)]"
              title="Rename Folder"
            >
              <Edit3 size={12} />
            </button>
            <button
              type="button"
              onClick={() => handleDeleteFolder(folder)}
              className="p-1 rounded hover:bg-red-500/10 text-red-500"
              title="Delete Folder"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="mt-0.5 space-y-0.5">
            {(folder.children || []).map((child) => renderFolderNode(child, depth + 1))}
            {(folder.files || []).map((file) => {
              const isSelectedFile = selectedFileId === file.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => handleSelectFile(file, folder)}
                  className={`w-full flex items-center justify-between gap-2 py-1.5 pr-2 rounded-lg text-left text-xs transition-colors ${
                    isSelectedFile
                      ? 'bg-[var(--color-primary)] text-white font-semibold shadow-2xs'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text-primary)]'
                  }`}
                  style={{ paddingLeft: `${(depth + 1) * 14 + 14}px` }}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <FileText size={13} className="shrink-0" />
                    <span className="truncate">{file.title}</span>
                  </span>
                  {file.status === 'DRAFT' && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${
                        isSelectedFile ? 'bg-white/20 text-white' : 'bg-amber-500/15 text-amber-600'
                      }`}
                    >
                      Draft
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full flex-1 min-h-full bg-[var(--color-surface)] p-0 space-y-0">
      <PageHeader
        title="Platform User Manual"
        description="Author module-by-module System Default manuals with nested sub-folders and push updates to all companies."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openCreateFolderModal(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] text-xs font-semibold text-[var(--color-text-primary)] transition-colors"
            >
              <FolderPlus size={14} />
              + New Folder
            </button>
            <button
              type="button"
              onClick={() => openCreateFolderModal(selectedFolderId)}
              disabled={!selectedFolderId}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] disabled:opacity-50 text-xs font-semibold text-[var(--color-text-primary)] transition-colors"
            >
              <FolderPlus size={14} />
              + New Sub-folder
            </button>
            <button
              type="button"
              onClick={() => handleCreateFile(selectedFolderId)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] text-xs font-semibold text-[var(--color-text-primary)] transition-colors"
            >
              <FilePlus size={14} />
              + New Manual File
            </button>
            <button
              type="button"
              onClick={handleSyncAllCompanies}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Syncing...' : 'Sync to All Companies'}
            </button>
          </div>
        }
      />

      {error && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {syncBanner && (
        <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} />
            <span>
              Synced to <strong>{syncBanner.companiesTargeted}</strong> companies —{' '}
              <strong>{syncBanner.foldersProvisioned}</strong> folders &{' '}
              <strong>{syncBanner.filesProvisioned}</strong> manual files provisioned/updated.
            </span>
          </div>
          <button type="button" onClick={() => setSyncBanner(null)} className="text-[11px] underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 border-t border-[var(--color-border)] min-h-[650px]">
        {/* Left Folder Tree Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-[var(--color-surface)] border-b lg:border-b-0 lg:border-r border-[var(--color-border)] rounded-none p-3 flex flex-col">
          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search folders or pages..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] px-1 mb-2">
            <span>{tree.totalFolders} folders</span>
            <span>{tree.totalFiles} files</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {loading ? (
              <div className="p-4 text-xs text-[var(--color-text-muted)]">Loading manual structure...</div>
            ) : filteredFolders.length === 0 ? (
              <div className="p-4 text-xs text-[var(--color-text-muted)]">No matching folders or files.</div>
            ) : (
              filteredFolders.map((folder) => renderFolderNode(folder, 0))
            )}
          </div>
        </aside>

        {/* Center/Main Editor & Live Preview */}
        <section className="lg:col-span-8 xl:col-span-9 bg-[var(--color-surface)] rounded-none p-4 sm:p-5 flex flex-col min-w-0">
          {!draftFile ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-[var(--color-text-muted)]">
              <BookOpen size={36} className="mb-3 opacity-40" />
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">Select or Create a Manual File</p>
              <p className="text-xs mt-1 max-w-md">
                Choose a module folder or sub-folder on the left to edit existing pages, or click "+ New Manual File" to author a new guide.
              </p>
            </div>
          ) : (
            <div className="flex flex-col h-full space-y-4">
              {/* File Metadata Header */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pb-3 border-b border-[var(--color-border)]">
                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-1">
                    Page Title
                  </label>
                  <input
                    type="text"
                    value={draftFile.title || ''}
                    onChange={(e) => setDraftFile({ ...draftFile, title: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-1">
                    Module / Folder Path
                  </label>
                  <input
                    type="text"
                    value={draftFile.modulePath || ''}
                    onChange={(e) => setDraftFile({ ...draftFile, modulePath: e.target.value })}
                    placeholder="e.g. Sales / Quotations"
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-1">
                    Status
                  </label>
                  <select
                    value={draftFile.status || 'PUBLISHED'}
                    onChange={(e) => setDraftFile({ ...draftFile, status: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)]"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={draftFile.sortOrder ?? 0}
                    onChange={(e) => setDraftFile({ ...draftFile, sortOrder: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)]"
                  />
                </div>
                <div className="md:col-span-12">
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-1">
                    Summary
                  </label>
                  <input
                    type="text"
                    value={draftFile.summary || ''}
                    onChange={(e) => setDraftFile({ ...draftFile, summary: e.target.value })}
                    placeholder="Short description shown in the Guide reader..."
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)]"
                  />
                </div>
              </div>

              {/* Editor Mode Switcher + Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] p-0.5">
                  {[
                    { id: 'edit', label: 'Markdown', icon: Edit3 },
                    { id: 'split', label: 'Split', icon: Columns },
                    { id: 'preview', label: 'Live Preview', icon: Eye },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setEditorMode(m.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          editorMode === m.id
                            ? 'bg-[var(--color-primary)] text-white'
                            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                      >
                        <Icon size={12} />
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  {saveMessage && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{saveMessage}</span>
                  )}
                  <button
                    type="button"
                    onClick={handleDeleteFile}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold transition-colors"
                  >
                    <Trash2 size={13} />
                    Delete File
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveFile}
                    disabled={savingFile}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-60"
                  >
                    <Save size={13} />
                    {savingFile ? 'Saving...' : 'Save File'}
                  </button>
                </div>
              </div>

              {/* Editor & Preview Panes */}
              <div className={`grid gap-4 flex-1 min-h-[420px] ${editorMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
                {(editorMode === 'edit' || editorMode === 'split') && (
                  <textarea
                    value={draftFile.contentMarkdown || ''}
                    onChange={(e) => setDraftFile({ ...draftFile, contentMarkdown: e.target.value })}
                    placeholder="Write Markdown manual content here..."
                    className="w-full h-full min-h-[420px] p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-xs font-mono text-[var(--color-text-primary)] resize-y focus:outline-none focus:border-[var(--color-primary)]"
                  />
                )}
                {(editorMode === 'preview' || editorMode === 'split') && (
                  <div className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)]/40 overflow-y-auto max-h-[560px]">
                    <MarkdownRenderer content={draftFile.contentMarkdown || ''} />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Create / Rename Folder Modal */}
      {folderModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveFolderModal}
            className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 shadow-sm space-y-4"
          >
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
              {folderModal.mode === 'create'
                ? folderModal.parentId
                  ? 'Create Sub-folder'
                  : 'Create Module Folder'
                : 'Rename Folder'}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">Folder Name</label>
              <input
                type="text"
                required
                value={folderNameInput}
                onChange={(e) => setFolderNameInput(e.target.value)}
                placeholder="e.g. Quotations & Approvals"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">Description</label>
              <input
                type="text"
                value={folderDescInput}
                onChange={(e) => setFolderDescInput(e.target.value)}
                placeholder="Optional summary of this manual section"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-primary)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFolderModal(null)}
                className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={folderSubmitting}
                className="px-4 py-1.5 rounded-xl bg-[var(--color-primary)] text-white text-xs font-semibold disabled:opacity-60"
              >
                {folderSubmitting ? 'Saving...' : 'Save Folder'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
