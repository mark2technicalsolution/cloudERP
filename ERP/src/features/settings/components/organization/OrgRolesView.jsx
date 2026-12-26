import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Shield,
  Plus,
  Search,
  Copy,
  Trash2,
  Edit2,
  Send,
  Save,
  Loader2,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  Info,
  X,
  RotateCcw,
  Users,
  Check,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { useAppDispatch } from '../../../../app/hooks';
import { addAlert } from '../../../notifications/notificationSlice';
import {
  getOrgRoleTemplates,
  createOrgRoleTemplate,
  updateOrgRoleTemplate,
  duplicateOrgRoleTemplate,
  updateOrgRoleTemplateStatus,
  deleteOrgRoleTemplate,
  previewApplyOrgRoleTemplate,
  applyOrgRoleTemplate,
  getOrgPermissionCatalog,
} from '../../../../api/sso/roleTemplate.api';
import { getAllFeatures } from '../../../../api/sso/feature';
import { getAllPermissions } from '../../../../api/sso/permission';
import { getActiveOrganizationId } from '../../../../api/common/roleCompanyContext';
import { useKeyboardShortcuts } from '../../../../context/ShortcutContext';
import PageHeader from '../../../../components/common/PageHeader';

const BASELINE_CORE_PERMISSIONS = new Set([
  'DASHBOARD:READ',
  'ORGANIZATION_APPEARANCE:READ',
  'PROFILE:READ',
  'PROFILE:UPDATE',
  'NOTIFICATIONS:READ',
  'NOTIFICATIONS:WRITE',
  'NOTIFICATIONS:UPDATE',
  'COMMUNICATION_CHAT:READ',
  'COMMUNICATION_CHAT:CREATE',
  'COMMUNICATION_CHAT:WRITE',
  'COMMUNICATION_CHAT:SEND',
]);

const isBaselineCorePermission = (featureCode, action) => {
  const fCode = (featureCode || '').toUpperCase().trim();
  const act = (action || '').toUpperCase().trim();
  return BASELINE_CORE_PERMISSIONS.has(`${fCode}:${act}`);
};

const hasBaselineCoreAction = (featureCode) => {
  const fCode = (featureCode || '').toUpperCase().trim();
  for (const code of BASELINE_CORE_PERMISSIONS) {
    if (code.startsWith(`${fCode}:`)) return true;
  }
  return false;
};
import Modal from '../../../../components/common/Modal';

/**
 * Tri-state Indeterminate Permission Checkbox
 * Identical behavior and styling as RolePermissionsSettings.jsx
 */
const PermissionCheckbox = ({ checked, indeterminate, disabled, onChange, title }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = Boolean(indeterminate);
    }
  }, [indeterminate]);

  if (disabled) {
    return (
      <div
        className="w-4 h-4 mx-auto opacity-20 bg-zinc-100 dark:bg-zinc-800 rounded border border-zinc-200 dark:border-zinc-700"
        title={title || 'Not applicable'}
      />
    );
  }

  return (
    <div className="flex justify-center" title={title}>
      <input
        type="checkbox"
        ref={ref}
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 text-emerald-600 dark:text-emerald-500 border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 rounded focus:ring-emerald-500 cursor-pointer transition-colors"
      />
    </div>
  );
};

/**
 * Helper to compute pagination page numbers with ellipsis (e.g. [1, 2, 3, 4, 5, '...', 18])
 */
const getPageNumbers = (current, total) => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [];
  if (current <= 4) {
    for (let i = 1; i <= 5; i++) pages.push(i);
    pages.push('...');
    pages.push(total);
  } else if (current >= total - 3) {
    pages.push(1);
    pages.push('...');
    for (let i = total - 4; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    pages.push('...');
    pages.push(current - 1);
    pages.push(current);
    pages.push(current + 1);
    pages.push('...');
    pages.push(total);
  }
  return pages;
};

export default function OrgRolesView({ organization, companies = [] }) {
  const dispatch = useAppDispatch();

  // Organization Metadata
  const orgName = organization?.displayName || organization?.name || organization?.legalName || 'Organization';
  const orgId = organization?.id || getActiveOrganizationId();

  // Data States
  const [templates, setTemplates] = useState([]);
  const [catalogModules, setCatalogModules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [searchRole, setSearchRole] = useState('');

  // Selected Permissions Matrix State
  const [selectedPerms, setSelectedPerms] = useState(new Set());
  const [expandedModules, setExpandedModules] = useState(new Set());
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Permissions Table Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDuplicateOpen, setIsDuplicateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isApplyOpen, setIsApplyOpen] = useState(false);

  // Form States
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Duplicate Modal State
  const [duplicateName, setDuplicateName] = useState('');

  // Deploy to Companies Modal State
  const [applySelectedCompanies, setApplySelectedCompanies] = useState([]);
  const [applyOverwrite, setApplyOverwrite] = useState(false);
  const [applyPreview, setApplyPreview] = useState(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  // ───────────────────────────────────────────────────────────────────────────
  // Initial Data Fetching
  // ───────────────────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = orgId ? { organizationId: orgId } : {};
      const [templatesRes, catalogRes] = await Promise.allSettled([
        getOrgRoleTemplates(params),
        getOrgPermissionCatalog(params),
      ]);

      let templatesList = [];
      if (templatesRes.status === 'fulfilled' && templatesRes.value) {
        templatesList = Array.isArray(templatesRes.value)
          ? templatesRes.value
          : templatesRes.value.content || templatesRes.value.templates || templatesRes.value.data || [];
      }
      setTemplates(templatesList);

      let modulesList = [];
      if (catalogRes.status === 'fulfilled' && catalogRes.value) {
        const cat = catalogRes.value;
        if (Array.isArray(cat)) {
          modulesList = cat;
        } else if (Array.isArray(cat.modules)) {
          modulesList = cat.modules;
        } else if (Array.isArray(cat.data?.modules)) {
          modulesList = cat.data.modules;
        }
      }

      // If catalog endpoint didn't provide modules, fall back to features & permissions
      if (modulesList.length === 0) {
        try {
          const [feats, perms] = await Promise.all([
            getAllFeatures(),
            getAllPermissions(),
          ]);
          const featsList = Array.isArray(feats) ? feats : feats?.data || feats?.content || [];
          const permsList = Array.isArray(perms) ? perms : perms?.data || perms?.content || [];

          const permsByFeature = new Map();
          permsList.forEach((p) => {
            const fCode = (p.featureCode || '').toUpperCase().trim();
            if (!permsByFeature.has(fCode)) {
              permsByFeature.set(fCode, []);
            }
            permsByFeature.get(fCode).push({
              id: p.id,
              action: (p.action || '').toUpperCase().trim(),
              permissionCode: (p.permissionCode || `${fCode}:${p.action}`).toUpperCase().trim(),
              description: p.description || '',
            });
          });

          const moduleMap = new Map();
          featsList.forEach((f) => {
            const modName = (f.moduleName || 'GENERAL').toUpperCase().trim();
            if (!moduleMap.has(modName)) {
              moduleMap.set(modName, {
                moduleName: modName,
                displayName: f.moduleName || modName,
                features: [],
              });
            }
            const fCode = (f.code || f.featureCode || '').toUpperCase().trim();
            moduleMap.get(modName).features.push({
              featureCode: fCode,
              featureName: f.name || f.featureName || fCode,
              description: f.description || '',
              permissions: permsByFeature.get(fCode) || [],
            });
          });

          modulesList = Array.from(moduleMap.values());
        } catch (e) {
          console.warn('Fallback features/permissions fetch failed:', e);
        }
      }

      setCatalogModules(modulesList);

      // Expand all modules by default
      if (modulesList.length > 0) {
        const initialExpanded = new Set();
        modulesList.forEach((m) => initialExpanded.add(m.moduleName || m.displayName));
        setExpandedModules(initialExpanded);
      }

      // Preserve or set selected role
      if (templatesList.length > 0) {
        setSelectedRoleId((prevId) => {
          const exists = templatesList.some((t) => t.id === prevId);
          return exists ? prevId : templatesList[0].id;
        });
      } else {
        setSelectedRoleId('');
      }
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to load role templates and permissions.',
        })
      );
    } finally {
      setIsLoading(false);
    }
  }, [dispatch, orgId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Currently selected role template
  const selectedRoleData = useMemo(() => {
    return templates.find((t) => t.id === selectedRoleId) || null;
  }, [templates, selectedRoleId]);

  // Sync permissions when selected role changes
  useEffect(() => {
    if (selectedRoleData) {
      const perms = new Set((selectedRoleData.permissions || []).map((p) => p.toUpperCase().trim()));
      setSelectedPerms(perms);
      setIsDirty(false);
    } else {
      setSelectedPerms(new Set());
      setIsDirty(false);
    }
    setCurrentPage(1);
  }, [selectedRoleData]);

  // Filtered Templates for left panel search
  const filteredTemplates = useMemo(() => {
    if (!searchRole.trim()) return templates;
    const term = searchRole.toLowerCase();
    return templates.filter((t) => {
      const name = (t.name || '').toLowerCase();
      const desc = (t.description || '').toLowerCase();
      const code = (t.code || '').toLowerCase();
      return name.includes(term) || desc.includes(term) || code.includes(term);
    });
  }, [templates, searchRole]);

  // ───────────────────────────────────────────────────────────────────────────
  // Dynamic Actions & Supported Features Analysis
  // ───────────────────────────────────────────────────────────────────────────
  const { supportedFeatureActions, keyToCodeMap, codeToKeyMap } = useMemo(() => {
    const supported = new Map();
    const keyToCode = new Map();
    const codeToKey = new Map();

    (catalogModules || []).forEach((m) => {
      (m.features || []).forEach((f) => {
        const fCode = (f.featureCode || f.code || '').toUpperCase().trim();
        if (!supported.has(fCode)) {
          supported.set(fCode, new Set());
        }
        (f.permissions || []).forEach((p) => {
          const act = (p.action || '').toUpperCase().trim();
          const pCode = (p.permissionCode || `${fCode}:${act}`).toUpperCase().trim();
          supported.get(fCode).add(act);
          keyToCode.set(`${fCode}:${act}`, pCode);
          codeToKey.set(pCode, `${fCode}:${act}`);
        });
      });
    });

    return { supportedFeatureActions: supported, keyToCodeMap: keyToCode, codeToKeyMap: codeToKey };
  }, [catalogModules]);

  // Calculate dynamic actions supported across the entire catalog and selected role
  const dynamicActions = useMemo(() => {
    const actionSet = new Set();

    (catalogModules || []).forEach((m) => {
      (m.features || []).forEach((f) => {
        (f.permissions || []).forEach((p) => {
          if (p.action) actionSet.add(p.action.toUpperCase().trim());
        });
      });
    });

    (selectedRoleData?.permissions || []).forEach((perm) => {
      if (typeof perm === 'string' && perm.includes(':')) {
        const parts = perm.split(':');
        if (parts[1]) actionSet.add(parts[1].toUpperCase().trim());
      }
    });

    const standardOrder = [
      'READ',
      'CREATE',
      'UPDATE',
      'WRITE',
      'DELETE',
      'APPROVE',
      'REJECT',
      'RETURN',
      'EXPORT',
      'ACTIVATE',
      'DEACTIVATE',
      'CANCEL',
      'DELEGATE',
    ];

    const result = [];
    standardOrder.forEach((act) => {
      if (actionSet.has(act)) {
        result.push({
          value: act,
          label: act.charAt(0).toUpperCase() + act.slice(1).toLowerCase(),
        });
        actionSet.delete(act);
      }
    });

    // Append any extra dynamic actions
    Array.from(actionSet)
      .sort()
      .forEach((act) => {
        result.push({
          value: act,
          label: act.charAt(0).toUpperCase() + act.slice(1).toLowerCase(),
        });
      });

    if (result.length === 0) {
      return standardOrder.slice(0, 8).map((act) => ({
        value: act,
        label: act.charAt(0).toUpperCase() + act.slice(1).toLowerCase(),
      }));
    }

    return result;
  }, [catalogModules, selectedRoleData]);

  // ───────────────────────────────────────────────────────────────────────────
  // Permission Matrix Pagination Data & Slicing
  // ───────────────────────────────────────────────────────────────────────────
  // Flatten all catalog features in module and catalog order
  const allFeatures = useMemo(() => {
    const list = [];
    (catalogModules || []).forEach((mod) => {
      const modName = mod.moduleName || mod.displayName;
      const modDisplayName = mod.displayName || mod.moduleName;
      (mod.features || []).forEach((feat) => {
        const fCode = (feat.featureCode || feat.code || '').toUpperCase().trim();
        list.push({
          ...feat,
          featureCode: fCode,
          moduleName: modName,
          moduleDisplayName: modDisplayName,
        });
      });
    });
    return list;
  }, [catalogModules]);

  const totalItems = allFeatures.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === safePage) return;
    setCurrentPage(newPage);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  const pagedFeatures = useMemo(() => {
    return allFeatures.slice(startIndex, endIndex);
  }, [allFeatures, startIndex, endIndex]);

  const pagedModules = useMemo(() => {
    const groups = [];
    let currentGroup = null;

    pagedFeatures.forEach((feat) => {
      if (!currentGroup || currentGroup.moduleName !== feat.moduleName) {
        currentGroup = {
          moduleName: feat.moduleName,
          displayName: feat.moduleDisplayName,
          features: [],
        };
        groups.push(currentGroup);
      }
      currentGroup.features.push(feat);
    });

    return groups;
  }, [pagedFeatures]);

  // ───────────────────────────────────────────────────────────────────────────
  // Permission Checkbox & State Helper Functions
  // ───────────────────────────────────────────────────────────────────────────
  const isFeatureActionSupported = useCallback(
    (featureCode, action) => {
      const fCode = (featureCode || '').toUpperCase().trim();
      const act = (action || '').toUpperCase().trim();
      const supported = supportedFeatureActions.get(fCode);
      return Boolean(supported && supported.has(act));
    },
    [supportedFeatureActions]
  );

  const getPermissionCode = useCallback(
    (featureCode, action) => {
      const fCode = (featureCode || '').toUpperCase().trim();
      const act = (action || '').toUpperCase().trim();
      return keyToCodeMap.get(`${fCode}:${act}`) || `${fCode}:${act}`;
    },
    [keyToCodeMap]
  );

  const isPermissionChecked = useCallback(
    (featureCode, action) => {
      if (isBaselineCorePermission(featureCode, action)) return true;
      const code = getPermissionCode(featureCode, action);
      const fCode = (featureCode || '').toUpperCase().trim();
      const act = (action || '').toUpperCase().trim();
      return selectedPerms.has(code) || selectedPerms.has(`${fCode}:${act}`);
    },
    [getPermissionCode, selectedPerms]
  );

  // Toggle single feature action with intuitive dependencies
  const toggleFeatureAction = useCallback(
    (featureCode, action) => {
      const fCode = (featureCode || '').toUpperCase().trim();
      const act = (action || '').toUpperCase().trim();
      if (isBaselineCorePermission(fCode, act)) return;
      const code = getPermissionCode(fCode, act);
      const next = new Set(selectedPerms);
      const isCurrentlyChecked = next.has(code) || next.has(`${fCode}:${act}`);

      if (isCurrentlyChecked) {
        next.delete(code);
        next.delete(`${fCode}:${act}`);
        // If unchecking READ, also remove non-baseline dependent actions like WRITE, DELETE
        if (act === 'READ') {
          if (!isBaselineCorePermission(fCode, 'WRITE')) {
            const writeCode = getPermissionCode(fCode, 'WRITE');
            next.delete(writeCode);
            next.delete(`${fCode}:WRITE`);
          }
          if (!isBaselineCorePermission(fCode, 'DELETE')) {
            const deleteCode = getPermissionCode(fCode, 'DELETE');
            next.delete(deleteCode);
            next.delete(`${fCode}:DELETE`);
          }
        }
      } else {
        next.add(code);
        // If checking WRITE or DELETE, automatically enable READ if supported
        if (act === 'WRITE' || act === 'DELETE') {
          if (isFeatureActionSupported(fCode, 'READ')) {
            const readCode = getPermissionCode(fCode, 'READ');
            next.add(readCode);
          }
        }
      }

      setSelectedPerms(next);
      setIsDirty(true);
    },
    [getPermissionCode, isFeatureActionSupported, selectedPerms]
  );

  // Toggle all actions for a feature
  const toggleFeatureAll = useCallback(
    (featureCode, isChecked) => {
      const fCode = (featureCode || '').toUpperCase().trim();
      const supported = supportedFeatureActions.get(fCode) || new Set();
      const next = new Set(selectedPerms);

      supported.forEach((act) => {
        const code = getPermissionCode(fCode, act);
        if (isChecked) {
          next.add(code);
        } else if (!isBaselineCorePermission(fCode, act)) {
          next.delete(code);
          next.delete(`${fCode}:${act}`);
        }
      });

      setSelectedPerms(next);
      setIsDirty(true);
    },
    [getPermissionCode, selectedPerms, supportedFeatureActions]
  );

  // Toggle single action across all features in a module
  const toggleModuleAction = useCallback(
    (moduleName, action, isChecked) => {
      const act = (action || '').toUpperCase().trim();
      const mod = catalogModules.find((m) => (m.moduleName || m.displayName) === moduleName);
      if (!mod) return;

      const next = new Set(selectedPerms);
      (mod.features || []).forEach((f) => {
        const fCode = (f.featureCode || f.code || '').toUpperCase().trim();
        if (isFeatureActionSupported(fCode, act)) {
          const code = getPermissionCode(fCode, act);
          if (isChecked) {
            next.add(code);
            if (act === 'WRITE' || act === 'DELETE') {
              if (isFeatureActionSupported(fCode, 'READ')) {
                next.add(getPermissionCode(fCode, 'READ'));
              }
            }
          } else if (!isBaselineCorePermission(fCode, act)) {
            next.delete(code);
            next.delete(`${fCode}:${act}`);
            if (act === 'READ') {
              if (!isBaselineCorePermission(fCode, 'WRITE')) {
                next.delete(getPermissionCode(fCode, 'WRITE'));
                next.delete(`${fCode}:WRITE`);
              }
              if (!isBaselineCorePermission(fCode, 'DELETE')) {
                next.delete(getPermissionCode(fCode, 'DELETE'));
                next.delete(`${fCode}:DELETE`);
              }
            }
          }
        }
      });

      setSelectedPerms(next);
      setIsDirty(true);
    },
    [catalogModules, getPermissionCode, isFeatureActionSupported, selectedPerms]
  );

  // Toggle all actions for all features in a module
  const toggleModuleAll = useCallback(
    (moduleName, isChecked) => {
      const mod = catalogModules.find((m) => (m.moduleName || m.displayName) === moduleName);
      if (!mod) return;

      const next = new Set(selectedPerms);
      (mod.features || []).forEach((f) => {
        const fCode = (f.featureCode || f.code || '').toUpperCase().trim();
        const supported = supportedFeatureActions.get(fCode) || new Set();
        supported.forEach((act) => {
          const code = getPermissionCode(fCode, act);
          if (isChecked) {
            next.add(code);
          } else if (!isBaselineCorePermission(fCode, act)) {
            next.delete(code);
            next.delete(`${fCode}:${act}`);
          }
        });
      });

      setSelectedPerms(next);
      setIsDirty(true);
    },
    [catalogModules, getPermissionCode, selectedPerms, supportedFeatureActions]
  );

  // Toggle module expanded state
  const toggleModuleExpanded = (modName) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(modName)) {
        next.delete(modName);
      } else {
        next.add(modName);
      }
      return next;
    });
  };

  // Tri-state helpers
  const getFeatureState = useCallback(
    (featureCode) => {
      const fCode = (featureCode || '').toUpperCase().trim();
      const supported = supportedFeatureActions.get(fCode) || new Set();
      if (supported.size === 0) {
        return { checked: false, indeterminate: false, disabled: true };
      }
      let checkedCount = 0;
      supported.forEach((act) => {
        if (isPermissionChecked(fCode, act)) {
          checkedCount++;
        }
      });
      return {
        checked: checkedCount === supported.size && supported.size > 0,
        indeterminate: checkedCount > 0 && checkedCount < supported.size,
        disabled: false,
      };
    },
    [isPermissionChecked, supportedFeatureActions]
  );

  const getModuleActionState = useCallback(
    (moduleName, action) => {
      const act = (action || '').toUpperCase().trim();
      const mod = catalogModules.find((m) => (m.moduleName || m.displayName) === moduleName);
      if (!mod) return { checked: false, indeterminate: false, disabled: true };

      const applicableFeatures = (mod.features || []).filter((f) => {
        const fCode = (f.featureCode || f.code || '').toUpperCase().trim();
        return isFeatureActionSupported(fCode, act);
      });

      if (applicableFeatures.length === 0) {
        return { checked: false, indeterminate: false, disabled: true };
      }

      const checkedCount = applicableFeatures.filter((f) => {
        const fCode = (f.featureCode || f.code || '').toUpperCase().trim();
        return isPermissionChecked(fCode, act);
      }).length;

      return {
        checked: checkedCount === applicableFeatures.length,
        indeterminate: checkedCount > 0 && checkedCount < applicableFeatures.length,
        disabled: false,
      };
    },
    [catalogModules, isFeatureActionSupported, isPermissionChecked]
  );

  const getModuleAllState = useCallback(
    (moduleName) => {
      const mod = catalogModules.find((m) => (m.moduleName || m.displayName) === moduleName);
      if (!mod) return { checked: false, indeterminate: false, disabled: true };

      let totalSupported = 0;
      let totalChecked = 0;

      (mod.features || []).forEach((f) => {
        const fCode = (f.featureCode || f.code || '').toUpperCase().trim();
        const supported = supportedFeatureActions.get(fCode) || new Set();
        totalSupported += supported.size;
        supported.forEach((act) => {
          if (isPermissionChecked(fCode, act)) {
            totalChecked++;
          }
        });
      });

      return {
        checked: totalChecked === totalSupported && totalSupported > 0,
        indeterminate: totalChecked > 0 && totalChecked < totalSupported,
        disabled: totalSupported === 0,
      };
    },
    [catalogModules, isPermissionChecked, supportedFeatureActions]
  );

  // ───────────────────────────────────────────────────────────────────────────
  // Save & CRUD Handlers
  // ───────────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!selectedRoleId || !selectedRoleData) return;
    setIsSaving(true);
    try {
      const merged = new Set(selectedPerms);
      BASELINE_CORE_PERMISSIONS.forEach((code) => merged.add(code));
      const permissionCodes = Array.from(merged);
      await updateOrgRoleTemplate(selectedRoleId, {
        name: selectedRoleData.name,
        description: selectedRoleData.description,
        status: selectedRoleData.status,
        permissionCodes,
      });

      // Update local state
      setTemplates((prev) =>
        prev.map((t) => (t.id === selectedRoleId ? { ...t, permissions: permissionCodes, permissionCount: permissionCodes.length } : t))
      );
      setIsDirty(false);
      dispatch(
        addAlert({
          type: 'success',
          message: `Permissions for role '${selectedRoleData.name}' saved successfully.`,
        })
      );
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to save role permissions.',
        })
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (selectedRoleData) {
      setSelectedPerms(new Set((selectedRoleData.permissions || []).map((p) => p.toUpperCase().trim())));
      setIsDirty(false);
    }
  };

  const saveRolesRef = useRef(null);
  saveRolesRef.current = handleSave;
  const orgRolesShortcuts = useMemo(() => ({
    SAVE_ACTIVE_FORM: () => saveRolesRef.current?.(),
  }), []);
  useKeyboardShortcuts(orgRolesShortcuts);

  // Open Create Modal
  const handleOpenCreate = () => {
    setFormName('');
    setFormDescription('');
    setFormActive(true);
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      dispatch(addAlert({ type: 'warning', message: 'Role template name is required.' }));
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createOrgRoleTemplate({
        name: formName.trim(),
        description: formDescription.trim(),
        permissionCodes: [],
      });

      dispatch(addAlert({ type: 'success', message: 'Role template created successfully.' }));
      setIsCreateOpen(false);
      await loadData();
      if (created?.id) {
        setSelectedRoleId(created.id);
      }
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to create role template.',
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (template) => {
    setFormName(template.name || '');
    setFormDescription(template.description || '');
    setFormActive(Boolean(template.status));
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim() || !selectedRoleId) {
      dispatch(addAlert({ type: 'warning', message: 'Role template name is required.' }));
      return;
    }

    setIsSubmitting(true);
    try {
      await updateOrgRoleTemplate(selectedRoleId, {
        name: formName.trim(),
        description: formDescription.trim(),
        status: formActive,
        permissionCodes: Array.from(selectedPerms),
      });

      dispatch(addAlert({ type: 'success', message: 'Role template updated successfully.' }));
      setIsEditOpen(false);
      await loadData();
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to update role template.',
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Duplicate Modal
  const handleOpenDuplicate = (template) => {
    setDuplicateName(`${template.name} (Copy)`);
    setIsDuplicateOpen(true);
  };

  const handleDuplicateSubmit = async (e) => {
    e.preventDefault();
    if (!duplicateName.trim() || !selectedRoleId) {
      dispatch(addAlert({ type: 'warning', message: 'New role template name is required.' }));
      return;
    }

    setIsSubmitting(true);
    try {
      const duplicated = await duplicateOrgRoleTemplate(selectedRoleId, duplicateName.trim());
      dispatch(addAlert({ type: 'success', message: 'Role template duplicated successfully.' }));
      setIsDuplicateOpen(false);
      await loadData();
      if (duplicated?.id) {
        setSelectedRoleId(duplicated.id);
      }
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to duplicate role template.',
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active/Inactive Status
  const handleToggleStatus = async () => {
    if (!selectedRoleId || !selectedRoleData) return;
    const newStatus = !selectedRoleData.status;
    try {
      await updateOrgRoleTemplateStatus(selectedRoleId, newStatus);
      setTemplates((prev) =>
        prev.map((t) => (t.id === selectedRoleId ? { ...t, status: newStatus } : t))
      );
      dispatch(
        addAlert({
          type: 'success',
          message: `Role template '${selectedRoleData.name}' is now ${newStatus ? 'Active' : 'Inactive'}.`,
        })
      );
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to update template status.',
        })
      );
    }
  };

  // Delete Template
  const handleDeleteSubmit = async () => {
    if (!selectedRoleId || !selectedRoleData) return;
    if (selectedRoleData.isSystem) {
      dispatch(addAlert({ type: 'warning', message: 'System role templates cannot be deleted.' }));
      return;
    }

    setIsSubmitting(true);
    try {
      await deleteOrgRoleTemplate(selectedRoleId);
      dispatch(addAlert({ type: 'success', message: 'Role template deleted successfully.' }));
      setIsDeleteOpen(false);
      await loadData();
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to delete role template.',
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // Deploy to Operating Companies Handlers
  // ───────────────────────────────────────────────────────────────────────────
  const handleOpenApply = () => {
    const companyIds = companies.map((c) => c.id || c.companyId).filter(Boolean);
    setApplySelectedCompanies(companyIds);
    setApplyOverwrite(false);
    setApplyPreview(null);
    setIsApplyOpen(true);
  };

  const handleToggleCompany = (companyId) => {
    setApplySelectedCompanies((prev) =>
      prev.includes(companyId) ? prev.filter((id) => id !== companyId) : [...prev, companyId]
    );
  };

  const handleSelectAllCompanies = () => {
    const allIds = companies.map((c) => c.id || c.companyId).filter(Boolean);
    if (applySelectedCompanies.length === allIds.length) {
      setApplySelectedCompanies([]);
    } else {
      setApplySelectedCompanies(allIds);
    }
  };

  const handlePreviewApply = async () => {
    if (!selectedRoleId || !applySelectedCompanies.length) {
      dispatch(addAlert({ type: 'warning', message: 'Please select at least one company.' }));
      return;
    }

    setIsPreviewing(true);
    try {
      const res = await previewApplyOrgRoleTemplate(
        selectedRoleId,
        {
          companyIds: applySelectedCompanies,
          overwriteExisting: applyOverwrite,
        },
        orgId ? { organizationId: orgId } : {}
      );
      setApplyPreview(res);
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to generate deployment preview.',
        })
      );
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirmDeploy = async () => {
    if (!selectedRoleId || !applySelectedCompanies.length) return;

    setIsApplying(true);
    try {
      const res = await applyOrgRoleTemplate(
        selectedRoleId,
        {
          companyIds: applySelectedCompanies,
          overwriteExisting: applyOverwrite,
        },
        orgId ? { organizationId: orgId } : {}
      );

      const parts = [];
      if (res?.createdCount > 0) parts.push(`${res.createdCount} created`);
      if (res?.updatedCount > 0) parts.push(`${res.updatedCount} updated`);
      if (res?.skippedCount > 0) parts.push(`${res.skippedCount} skipped`);

      dispatch(
        addAlert({
          type: 'success',
          message: `Role template deployed successfully: ${parts.length ? parts.join(', ') : 'Applied'} across selected companies.`,
        })
      );
      setIsApplyOpen(false);
      await loadData();
    } catch (err) {
      dispatch(
        addAlert({
          type: 'error',
          message: err?.response?.data?.message || err?.message || 'Failed to deploy role template.',
        })
      );
    } finally {
      setIsApplying(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // Render
  // ───────────────────────────────────────────────────────────────────────────
  return (
    <div className="w-full flex-1 flex flex-col min-h-full bg-[var(--color-surface)] relative">
      {/* ── Page Header ── */}
      <PageHeader
        title="Role Management"
        description="Centrally configure organization role templates and deploy them across operating companies."
      >
        <button
          type="button"
          onClick={handleOpenCreate}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={16} />
          <span>Create Role</span>
        </button>
      </PageHeader>

      {/* ── Main Two-Column Layout ── */}
      <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-0 divide-y md:divide-y-0 md:divide-x divide-[var(--color-border)] items-start flex-1">
        {/* ── LEFT PANEL: Role Template List ── */}
        <div className="md:col-span-4 lg:col-span-3 flex flex-col bg-white dark:bg-[#161922] rounded-none border border-zinc-200/90 dark:border-[#2A2F3D] md:sticky md:top-6 self-start overflow-hidden">
          <div className="p-4 border-b border-zinc-100 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/60 shrink-0">
            <h3 className="font-semibold text-zinc-800 dark:text-zinc-200 mb-1">Roles</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Select a role to view and manage permissions
            </p>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" size={15} />
              <input
                type="text"
                placeholder="Search roles..."
                value={searchRole}
                onChange={(e) => setSearchRole(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-sm bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-blue-500/20 focus:border-zinc-900 dark:focus:border-blue-500"
              />
            </div>
          </div>

          <div className="overflow-y-auto p-3 space-y-2 custom-scrollbar max-h-[500px] md:max-h-[calc(100vh-14rem)]">
            {isLoading ? (
              <div className="p-8 text-center text-zinc-400">
                <Loader2 className="animate-spin mx-auto w-6 h-6" />
                <span className="text-xs mt-2 block">Loading role templates...</span>
              </div>
            ) : filteredTemplates.length === 0 ? (
              <div className="p-6 text-center text-sm text-zinc-500 dark:text-zinc-400 space-y-2">
                <Shield size={24} className="mx-auto text-zinc-300 dark:text-zinc-600" />
                <p className="font-medium">
                  {searchRole ? 'No matching role templates' : 'No role templates configured'}
                </p>
                <p className="text-xs text-zinc-400">
                  {searchRole ? 'Try adjusting your search keywords.' : 'Click "Create Role" above to set up your first template.'}
                </p>
              </div>
            ) : (
              filteredTemplates.map((role) => {
                const isSelected = selectedRoleId === role.id;
                const permCount = role.permissions?.length ?? role.permissionCount ?? 0;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      if (isDirty && role.id !== selectedRoleId) {
                        if (!window.confirm('You have unsaved permission changes. Switch role without saving?')) {
                          return;
                        }
                      }
                      setSelectedRoleId(role.id);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${isSelected
                        ? 'bg-[var(--color-primary-light)]/50 border-[var(--color-primary)]/40 ring-1 ring-[var(--color-primary)]/15 shadow-2xs'
                        : 'bg-white dark:bg-[#161922] border-zinc-200/80 dark:border-[#2A2F3D] hover:border-zinc-300 dark:hover:border-zinc-600 hover:bg-zinc-50/80 dark:hover:bg-[#1D212C]'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 self-start transition-colors ${isSelected
                              ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] border border-[var(--color-primary)]/20'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-700/60'
                            }`}
                        >
                          <Users size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 tracking-tight truncate">
                              {role.name}
                            </span>
                            {role.status ? (
                              <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/30">
                                <CheckCircle2 size={10} /> Active
                              </span>
                            ) : (
                              <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                                Inactive
                              </span>
                            )}
                          </div>
                          {role.description && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                              {role.description}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                            <span className="whitespace-nowrap font-medium text-zinc-600 dark:text-zinc-300">
                              {role.isSystem ? 'System' : 'Custom'}
                            </span>
                            <span className="text-zinc-300 dark:text-zinc-600">·</span>
                            <span className="whitespace-nowrap tabular-nums">
                              {permCount} {permCount === 1 ? 'perm' : 'perms'}
                            </span>
                            {role.appliedCompaniesCount !== undefined && (
                              <>
                                <span className="text-zinc-300 dark:text-zinc-600">·</span>
                                <span className="whitespace-nowrap tabular-nums">
                                  {role.appliedCompaniesCount} {role.appliedCompaniesCount === 1 ? 'company' : 'companies'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ── RIGHT PANEL: Permissions Matrix & Role Details ── */}
        <div className="md:col-span-8 lg:col-span-9 flex flex-col bg-white dark:bg-[#161922] rounded-none border border-zinc-200/90 dark:border-[#2A2F3D]">
          {selectedRoleData ? (
            <>
              {/* Role Header */}
              <div className="p-5 border-b border-zinc-100 dark:border-[#2A2F3D] shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-1.5">
                      <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{selectedRoleData.name}</h2>
                      {selectedRoleData.status ? (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/30">
                          <CheckCircle2 size={12} /> Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                          Inactive
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] border border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40">
                        {selectedRoleData.isSystem ? 'System Role' : 'Custom Role'}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="whitespace-nowrap">{selectedRoleData.isSystem ? 'System Template' : 'Organization Role Template'}</span>
                      <span className="text-zinc-300 dark:text-zinc-600">·</span>
                      <span className="whitespace-nowrap tabular-nums">{selectedPerms.size} configured permissions</span>
                      <span className="text-zinc-300 dark:text-zinc-600">·</span>
                      <span className="whitespace-nowrap tabular-nums">Deployed to {selectedRoleData.appliedCompaniesCount ?? 0} {(selectedRoleData.appliedCompaniesCount ?? 0) === 1 ? 'company' : 'companies'}</span>
                    </div>
                    {Array.isArray(selectedRoleData.appliedCompanies) && selectedRoleData.appliedCompanies.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {selectedRoleData.appliedCompanies.map((c, idx) => (
                          <span
                            key={c.companyId || c.id || idx}
                            className="inline-flex items-center text-[11px] px-2 py-0.5 rounded-md bg-[var(--color-primary-light)]/60 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-medium"
                          >
                            {c.companyName || c.companyCode || 'Company'}
                          </span>
                        ))}
                      </div>
                    )}
                    {selectedRoleData.description && (
                      <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {selectedRoleData.description}
                      </p>
                    )}
                  </div>

                  {/* Actions Toolbar */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(selectedRoleData)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#1D212C] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors shadow-2xs"
                    >
                      <Edit2 size={13} /> Edit Role
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenDuplicate(selectedRoleData)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#1D212C] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors shadow-2xs"
                    >
                      <Copy size={13} /> Duplicate Role
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenApply}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors shadow-2xs"
                    >
                      <Send size={13} /> Deploy to Companies
                    </button>
                    {!selectedRoleData.isSystem && (
                      <button
                        type="button"
                        onClick={() => setIsDeleteOpen(true)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors shadow-2xs"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving || !isDirty}
                      className="btn-primary flex items-center gap-2 text-xs py-1.5 px-3.5"
                    >
                      {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>

              {/* Info Alert Callout Banner */}
              <div className="px-5 py-4 bg-blue-50/50 dark:bg-blue-500/10 border-b border-blue-100 dark:border-blue-500/20 flex items-start gap-3 shrink-0">
                <Info size={18} className="text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  These permissions define the organization role template. Deploying updates will sync permissions across assigned operating companies while preserving existing user role assignments.
                </p>
              </div>

              {/* Table Container */}
              <div className="w-full overflow-x-auto min-w-0 custom-scrollbar">
                {isLoading ? (
                  <div className="p-12 flex justify-center text-zinc-400">
                    <Loader2 className="animate-spin w-8 h-8" />
                  </div>
                ) : (
                  <div className="erp-table-container">
                  <table className="w-full text-left border-collapse min-w-[1200px]" aria-label="Role Permissions Matrix">
                    <thead className="sticky top-0 bg-zinc-50 dark:bg-[#1D212C] z-20 border-b border-zinc-200 dark:border-[#2A2F3D]">
                      <tr>
                        <th
                          scope="col"
                          className="py-3 px-6 text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider border-b border-zinc-200 dark:border-[#2A2F3D] min-w-[240px]"
                        >
                          Feature
                        </th>
                        <th
                          scope="col"
                          className="py-3 px-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider text-center border-b border-zinc-200 dark:border-[#2A2F3D] w-20"
                        >
                          Select all
                        </th>
                        {dynamicActions.map((action) => (
                          <th
                            key={action.value}
                            scope="col"
                            className="py-3 px-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider text-center border-b border-zinc-200 dark:border-[#2A2F3D] w-16 min-w-[64px]"
                          >
                            {action.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                      {pagedModules.length === 0 ? (
                        <tr>
                          <td
                            colSpan={2 + dynamicActions.length}
                            className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400"
                          >
                            No permission features available in catalog.
                          </td>
                        </tr>
                      ) : (
                        pagedModules.map((mod) => {
                          const modName = mod.moduleName;
                          const isExpanded = expandedModules.has(modName);
                          const modAllState = getModuleAllState(modName);
                          const fullModule = catalogModules.find(
                            (m) => (m.moduleName || m.displayName) === modName
                          );
                          const totalModFeatures = (fullModule?.features || []).length;

                          return (
                            <React.Fragment key={`${modName}-${safePage}`}>
                              {/* Module Header Row */}
                              <tr
                                className={`group transition-colors ${isExpanded
                                    ? 'bg-zinc-50/50 dark:bg-[#1D212C]/60'
                                    : 'bg-white dark:bg-[#161922] hover:bg-zinc-50 dark:hover:bg-[#1D212C]'
                                  }`}
                              >
                                <td className="py-3 px-6 min-w-[240px]">
                                  <button
                                    type="button"
                                    onClick={() => toggleModuleExpanded(modName)}
                                    className="flex items-center gap-2.5 w-full text-left font-bold text-zinc-800 dark:text-zinc-200 text-sm"
                                  >
                                    <div
                                      className={`text-zinc-400 dark:text-zinc-500 transition-transform duration-150 ${isExpanded ? 'rotate-90' : ''
                                        }`}
                                    >
                                      <ChevronRight size={16} />
                                    </div>
                                    <LayoutGrid size={16} className="text-zinc-400 dark:text-zinc-500" />
                                    <span>{mod.displayName || mod.moduleName}</span>
                                    <span className="text-[11px] font-normal text-zinc-400">
                                      ({totalModFeatures} features)
                                    </span>
                                  </button>
                                </td>
                                <td className="py-3 px-2 text-center">
                                  <PermissionCheckbox
                                    checked={modAllState.checked}
                                    indeterminate={modAllState.indeterminate}
                                    disabled={modAllState.disabled}
                                    onChange={(checked) => toggleModuleAll(modName, checked)}
                                    title="Select all permissions in module"
                                  />
                                </td>
                                {dynamicActions.map((action) => {
                                  const modActionState = getModuleActionState(modName, action.value);
                                  return (
                                    <td key={action.value} className="py-3 px-2 text-center">
                                      {modActionState.disabled ? (
                                        <span
                                          className="text-zinc-300 dark:text-zinc-600 text-xs font-medium select-none"
                                          title="Unsupported in module"
                                        >
                                          —
                                        </span>
                                      ) : (
                                        <PermissionCheckbox
                                          checked={modActionState.checked}
                                          indeterminate={modActionState.indeterminate}
                                          disabled={false}
                                          onChange={(checked) => toggleModuleAction(modName, action.value, checked)}
                                          title={`Toggle all ${action.label} in module`}
                                        />
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>

                              {/* Feature Rows */}
                              {isExpanded &&
                                (mod.features || []).map((feature) => {
                                  const fCode = (feature.featureCode || feature.code || '').toUpperCase().trim();
                                  const featAllState = getFeatureState(fCode);

                                  return (
                                    <tr
                                      key={fCode}
                                      className="bg-white dark:bg-[#161922] hover:bg-zinc-50/50 dark:hover:bg-[#1D212C]/50 transition-colors"
                                    >
                                      <td className="py-2.5 px-6 pl-14 min-w-[240px]">
                                          <div className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-200">
                                            <span>{feature.featureName || feature.name || fCode}</span>
                                            {hasBaselineCoreAction(fCode) && (
                                              <span
                                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20"
                                                title="Includes baseline Core permissions automatically shared across all roles"
                                              >
                                                Baseline
                                              </span>
                                            )}
                                          </div>
                                          {feature.description && (
                                            <div className="text-xs text-zinc-400 dark:text-zinc-500 truncate max-w-xs">
                                              {feature.description}
                                            </div>
                                          )}
                                      </td>
                                      <td className="py-2.5 px-2 bg-zinc-50/30 dark:bg-[#1D212C]/30 text-center">
                                        <PermissionCheckbox
                                          checked={featAllState.checked}
                                          indeterminate={featAllState.indeterminate}
                                          disabled={featAllState.disabled}
                                          onChange={(checked) => toggleFeatureAll(fCode, checked)}
                                          title="Select all actions for feature"
                                        />
                                      </td>
                                      {dynamicActions.map((action) => {
                                        const supported = isFeatureActionSupported(fCode, action.value);
                                        if (!supported) {
                                          return (
                                            <td key={action.value} className="py-2.5 px-2 text-center">
                                              <span
                                                className="text-zinc-300 dark:text-zinc-600 text-xs font-medium select-none"
                                                title="Not supported"
                                              >
                                                —
                                              </span>
                                            </td>
                                          );
                                        }
                                        const isChecked = isPermissionChecked(fCode, action.value);
                                        const isBaseline = isBaselineCorePermission(fCode, action.value);
                                        return (
                                          <td key={action.value} className="py-2.5 px-2 text-center">
                                            <PermissionCheckbox
                                              checked={isChecked}
                                              disabled={isBaseline}
                                              onChange={() => toggleFeatureAction(fCode, action.value)}
                                              title={
                                                isBaseline
                                                  ? `Baseline Core permission (${fCode}:${action.value}) — automatically included for all roles`
                                                  : `${action.label} on ${feature.featureName || fCode}`
                                              }
                                            />
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  );
                                })}
                            </React.Fragment>
                          );
                        }))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>

              {/* Permissions Table Pagination */}
              <div className="w-full px-4 py-3 sm:px-6 bg-white dark:bg-[#161922] border-t border-blue-100/80 dark:border-[#2A2F3D] flex flex-wrap items-center justify-between gap-4 text-xs">
                {/* Left: Summary */}
                <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                  Showing{' '}
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {totalItems === 0 ? '0–0' : `${startIndex + 1}–${endIndex}`}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {totalItems}
                  </span>{' '}
                  permissions
                </div>

                {/* Center: Rows per page */}
                <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                  <label htmlFor="rows-per-page-select" className="whitespace-nowrap">
                    Rows per page:
                  </label>
                  <div className="relative">
                    <select
                      id="rows-per-page-select"
                      value={pageSize}
                      onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                      className="h-8 pl-2.5 pr-6 py-1 text-xs font-semibold bg-white dark:bg-[#1D212C] border border-blue-200 dark:border-[#2A2F3D] rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer shadow-2xs hover:border-blue-300 dark:hover:border-zinc-600 transition-colors appearance-none"
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400">
                      ▼
                    </div>
                  </div>
                </div>

                {/* Right: Page Navigation Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="h-8 min-w-[32px] px-2 flex items-center justify-center rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1D212C] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#222736] hover:border-zinc-300 dark:hover:border-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs active:scale-95"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  {getPageNumbers(safePage, totalPages).map((p, idx) =>
                    p === '...' ? (
                      <span
                        key={`dots-${idx}`}
                        className="h-8 min-w-[32px] px-1 flex items-center justify-center text-zinc-400 dark:text-zinc-500 text-xs select-none"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handlePageChange(p)}
                        className={`h-8 min-w-[32px] px-2.5 flex items-center justify-center rounded-lg text-xs transition-colors shadow-2xs active:scale-95 ${p === safePage
                            ? 'font-bold bg-[#1E3A8A] text-white border border-[#1E3A8A] shadow-xs cursor-default'
                            : 'font-semibold bg-white dark:bg-[#1D212C] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#2A2F3D] hover:bg-zinc-50 dark:hover:bg-[#222736] hover:border-zinc-300 dark:hover:border-zinc-600'
                          }`}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="h-8 min-w-[32px] px-2 flex items-center justify-center rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#1D212C] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#222736] hover:border-zinc-300 dark:hover:border-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs active:scale-95"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-4 border-t border-zinc-200 dark:border-[#2A2F3D] bg-zinc-50/80 dark:bg-[#1D212C]/80 flex justify-between items-center rounded-b-xl shrink-0">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isDirty ? (
                    <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500 inline-block animate-pulse" />
                      Unsaved permission changes
                    </span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      All changes saved
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={!isDirty || isSaving}
                    className="px-3.5 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 bg-white dark:bg-[#161922] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg shadow-2xs hover:bg-zinc-50 dark:hover:bg-[#1D212C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving || !isDirty}
                    className="btn-primary flex items-center gap-2 text-xs py-1.5 px-3.5"
                  >
                    {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save Changes
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-zinc-500 dark:text-zinc-400 bg-zinc-50/50 dark:bg-[#161922] space-y-3">
              <Shield size={36} className="text-zinc-300 dark:text-zinc-600" />
              <p className="font-semibold text-zinc-700 dark:text-zinc-300">No Role Selected</p>
              <p className="text-xs text-zinc-400 text-center max-w-sm">
                Select a role from the left panel to configure its permissions matrix, or click "Create Role" to create a new template.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: Create Role Template */}
      {/* ─────────────────────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => !isSubmitting && setIsCreateOpen(false)}
        title="Create Organization Role Template"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
              Role Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. Finance Auditor"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1D212C] border border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-blue-500/20"
              required
              disabled={isSubmitting}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Describe this role template's organizational purpose..."
              rows={3}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1D212C] border border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-blue-500/20 resize-none"
              disabled={isSubmitting}
            />
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-zinc-100 dark:border-[#2A2F3D]">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#161922] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#1D212C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formName.trim()}
              className="btn-primary flex items-center gap-2 text-xs"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Create Template
            </button>
          </div>
        </form>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: Edit Role Template */}
      {/* ─────────────────────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isSubmitting && setIsEditOpen(false)}
        title="Edit Role Template"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
              Role Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1D212C] border border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-blue-500/20"
              required
              disabled={isSubmitting}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1D212C] border border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-blue-500/20 resize-none"
              disabled={isSubmitting}
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="edit-role-active"
              checked={formActive}
              onChange={(e) => setFormActive(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              disabled={isSubmitting}
            />
            <label htmlFor="edit-role-active" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
              Active Status
            </label>
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-zinc-100 dark:border-[#2A2F3D]">
            <button
              type="button"
              onClick={() => setIsEditOpen(false)}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#161922] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#1D212C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formName.trim()}
              className="btn-primary flex items-center gap-2 text-xs"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: Duplicate Role Template */}
      {/* ─────────────────────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isDuplicateOpen}
        onClose={() => !isSubmitting && setIsDuplicateOpen(false)}
        title="Duplicate Role Template"
      >
        <form onSubmit={handleDuplicateSubmit} className="space-y-4">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Creates a new organization role template cloned with all permissions from{' '}
            <strong className="text-zinc-800 dark:text-zinc-200">{selectedRoleData?.name}</strong>.
          </p>
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
              New Template Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={duplicateName}
              onChange={(e) => setDuplicateName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1D212C] border border-zinc-300 dark:border-[#2A2F3D] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-blue-500/20"
              required
              disabled={isSubmitting}
            />
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-zinc-100 dark:border-[#2A2F3D]">
            <button
              type="button"
              onClick={() => setIsDuplicateOpen(false)}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#161922] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#1D212C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !duplicateName.trim()}
              className="btn-primary flex items-center gap-2 text-xs"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}
              Duplicate Template
            </button>
          </div>
        </form>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: Delete Confirmation */}
      {/* ─────────────────────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => !isSubmitting && setIsDeleteOpen(false)}
        title="Delete Role Template"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-800 dark:text-rose-300 text-xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Are you sure you want to delete this template?</p>
              <p className="mt-1">
                Role template <strong>{selectedRoleData?.name}</strong> will be permanently deleted. Any companies linked to this template will keep their existing roles unlinked.
              </p>
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-zinc-100 dark:border-[#2A2F3D]">
            <button
              type="button"
              onClick={() => setIsDeleteOpen(false)}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#161922] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#1D212C]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteSubmit}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg flex items-center gap-2 shadow-2xs"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Confirm Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 5: Deploy to Operating Companies */}
      {/* ─────────────────────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isApplyOpen}
        onClose={() => !isApplying && setIsApplyOpen(false)}
        title={`Deploy Role Template: ${selectedRoleData?.name || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5">
          <div className="p-3.5 bg-blue-50/60 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{selectedRoleData?.name}</span>
              <span className="text-zinc-500 dark:text-zinc-400 block mt-0.5">
                {selectedPerms.size} permissions will be synchronized
              </span>
            </div>
            <span className="px-2 py-0.5 rounded font-mono font-bold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
              {companies.length} Operating Companies
            </span>
          </div>

          {/* Companies Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                Target Operating Companies ({applySelectedCompanies.length}/{companies.length})
              </label>
              <button
                type="button"
                onClick={handleSelectAllCompanies}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {applySelectedCompanies.length === companies.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto rounded-lg border border-zinc-200 dark:border-[#2A2F3D] divide-y divide-zinc-100 dark:divide-[#2A2F3D] p-1 bg-zinc-50/50 dark:bg-[#1D212C]/40 custom-scrollbar">
              {companies.length === 0 ? (
                <div className="p-4 text-center text-xs text-zinc-400 italic">No operating companies registered.</div>
              ) : (
                companies.map((c) => {
                  const companyId = c.id || c.companyId;
                  const isChecked = applySelectedCompanies.includes(companyId);
                  const alreadyDeployed = Array.isArray(selectedRoleData?.appliedCompanies) &&
                    selectedRoleData.appliedCompanies.some((ac) => ac.companyId === companyId);

                  return (
                    <label
                      key={companyId}
                      className="flex items-center justify-between p-2.5 hover:bg-white dark:hover:bg-[#1D212C] rounded-md cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleCompany(companyId)}
                          className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                            {c.name || c.displayName || c.companyName}
                          </div>
                          <div className="text-[10px] text-zinc-400 font-mono">
                            {c.code || c.companyCode || companyId}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {alreadyDeployed && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            Already Deployed
                          </span>
                        )}
                        <span className="text-[10px] text-zinc-400">
                          {isChecked ? 'Will Deploy' : 'Skipped'}
                        </span>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Overwrite Checkbox */}
          <div className="p-3 bg-zinc-50 dark:bg-[#1D212C]/60 border border-zinc-200 dark:border-[#2A2F3D] rounded-lg">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={applyOverwrite}
                onChange={(e) => setApplyOverwrite(e.target.checked)}
                className="w-4 h-4 mt-0.5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  Overwrite company-specific permission customizations
                </span>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                  If unchecked, existing company roles will merge permissions safely. If checked, target company roles will strictly mirror this template. User role assignments are always preserved.
                </p>
              </div>
            </label>
          </div>

          {/* Preview Button & Results */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handlePreviewApply}
              disabled={isPreviewing || !applySelectedCompanies.length}
              className="w-full py-2 px-3 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-[#2A2F3D] bg-white dark:bg-[#1D212C] hover:bg-zinc-50 dark:hover:bg-[#222736] text-zinc-700 dark:text-zinc-300 flex items-center justify-center gap-2 transition-colors"
            >
              {isPreviewing ? <Loader2 size={13} className="animate-spin" /> : <Eye size={13} />}
              <span>{applyPreview ? 'Refresh Deployment Preview' : 'Preview Differences Before Deploying'}</span>
            </button>

            {applyPreview && (() => {
              const previewCreated =
                applyPreview.createdCount ??
                applyPreview.companies?.filter((c) => !c.hasRole)?.length ??
                0;
              const previewUpdated =
                applyPreview.updatedCount ??
                applyPreview.companies?.filter((c) => c.hasRole)?.length ??
                0;
              const previewSkipped =
                applyPreview.skippedCount ??
                0;

              return (
                <div className="p-3 rounded-none border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] text-xs space-y-2">
                  <div className="flex items-center justify-between font-semibold border-b border-zinc-100 dark:border-[#2A2F3D] pb-1.5">
                    <span>Impact Summary</span>
                    <div className="flex gap-2 text-[11px]">
                      <span className="text-emerald-600 font-bold">{previewCreated} to create</span>
                      <span>•</span>
                      <span className="text-blue-600 font-bold">{previewUpdated} to update</span>
                      <span>•</span>
                      <span className="text-zinc-400">{previewSkipped} skipped</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    Deployment is ready. User memberships and assigned credentials will not be altered.
                  </p>
                </div>
              );
            })()}
          </div>

          {/* Footer Actions */}
          <div className="pt-3 flex justify-end gap-3 border-t border-zinc-100 dark:border-[#2A2F3D]">
            <button
              type="button"
              onClick={() => setIsApplyOpen(false)}
              disabled={isApplying}
              className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#161922] border border-zinc-300 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#1D212C]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeploy}
              disabled={isApplying || !applySelectedCompanies.length}
              className="btn-primary flex items-center gap-2 text-xs py-2 px-4"
            >
              {isApplying ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              Deploy to {applySelectedCompanies.length} Companies
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
