import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SHORTCUT_REGISTRY, matchShortcutEvent } from '../config/shortcutConfig';
import { useRBAC } from '../utils/rbac';
import { useAppSelector } from '../app/hooks';
import { selectSelectedCompany } from '../features/company-management/companySlice';
import { selectAuthContext } from '../features/auth/authSlice';

const ShortcutContext = createContext(null);

export function isEditableTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const tagName = String(target.tagName || '').toUpperCase();
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  if (target.isContentEditable) return true;
  if (typeof target.closest === 'function' && target.closest('[contenteditable="true"], .ProseMirror, .ql-editor')) {
    return true;
  }
  return false;
}

export function ShortcutProvider({ children }) {
  const navigate = useNavigate();
  const params = useParams();
  const { canViewModule } = useRBAC();
  const selectedCompany = useAppSelector(selectSelectedCompany);
  const authContext = useAppSelector(selectAuthContext);

  const [helpOpen, setHelpOpen] = useState(false);

  // Stack of registered scoped handlers (topmost handler wins for modal-scoped actions like SAVE/EXIT)
  // Entry: { id, action, handler, scopeLevel }
  const handlersRef = useRef([]);
  const nextHandlerIdRef = useRef(1);

  const companyId = params?.companyId || selectedCompany?.id || authContext?.activeCompanyId || authContext?.currentCompany?.id || null;

  const registerActionHandler = useCallback((action, handler, options = {}) => {
    const id = nextHandlerIdRef.current++;
    handlersRef.current.push({
      id,
      action,
      handler,
      priority: Number(options.priority || 0),
    });
    return () => {
      handlersRef.current = handlersRef.current.filter((item) => item.id !== id);
    };
  }, []);

  const getTopHandler = useCallback((action) => {
    const matching = handlersRef.current.filter((item) => item.action === action);
    if (matching.length === 0) return null;
    // Highest priority first, then most recently mounted (LIFO)
    matching.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : a.id - b.id));
    return matching[matching.length - 1];
  }, []);

  const hasPermissionForShortcut = useCallback(
    (shortcut) => {
      if (!shortcut) return false;
      if (!shortcut.permission) return true;
      return Boolean(canViewModule(shortcut.permission));
    },
    [canViewModule]
  );

  const navigateToShortcutRoute = useCallback(
    (shortcut) => {
      if (!shortcut?.route) return false;
      if (!hasPermissionForShortcut(shortcut)) return false;
      const targetPath = companyId ? `/company/${companyId}${shortcut.route}` : shortcut.route;
      navigate(targetPath);
      return true;
    },
    [companyId, hasPermissionForShortcut, navigate]
  );

  useEffect(() => {
    const handleGlobalKeyDown = (event) => {
      if (event.key === 'Escape' && event.target?.closest?.('[data-focus-scope],[data-custom-select-dropdown]')) return;
      // Prevent browser help popup on F1 / Alt+F1
      if (String(event.key || '').toLowerCase() === 'f1') {
        event.preventDefault();
      }

      const inInput = isEditableTarget(event.target);

      for (const shortcut of SHORTCUT_REGISTRY) {
        if (shortcut.displayOnly) continue;
        if (!matchShortcutEvent(event, shortcut)) continue;

        // Skip single-key / F-key shortcuts when typing in an input unless explicitly allowed
        if (inInput && !shortcut.allowInInput) {
          return;
        }

        // Handle built-in help modal shortcut
        if (shortcut.action === 'OPEN_HELP') {
          if (shortcut.preventDefault) event.preventDefault();
          setHelpOpen((prev) => !prev);
          return;
        }

        // Check if a scoped handler (modal/form/page) is registered for this action
        const topHandler = shortcut.action ? getTopHandler(shortcut.action) : null;

        // For Ctrl+A inside an editable field: only intercept when a form/modal save handler is active,
        // otherwise preserve native browser Select-All text behavior.
        if (inInput && shortcut.requireActiveHandlerInInput && (event.ctrlKey || event.metaKey) && !topHandler) {
          return;
        }

        if (topHandler) {
          if (shortcut.preventDefault || shortcut.action === 'SAVE_ACTIVE_FORM') {
            event.preventDefault();
          }
          topHandler.handler(event);
          return;
        }

        // Route-based navigation shortcut (RBAC guarded)
        if (shortcut.route) {
          if (shortcut.preventDefault) event.preventDefault();
          if (hasPermissionForShortcut(shortcut)) {
            navigateToShortcutRoute(shortcut);
          }
          return;
        }

        // Default fallbacks for Print / Export when no page override is registered
        if (shortcut.action === 'PRINT_CURRENT') {
          if (shortcut.preventDefault) event.preventDefault();
          window.print();
          return;
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, [getTopHandler, hasPermissionForShortcut, navigateToShortcutRoute]);

  const value = useMemo(
    () => ({
      shortcuts: SHORTCUT_REGISTRY,
      helpOpen,
      setHelpOpen,
      openHelp: () => setHelpOpen(true),
      closeHelp: () => setHelpOpen(false),
      registerActionHandler,
      hasPermissionForShortcut,
      navigateToShortcutRoute,
    }),
    [helpOpen, registerActionHandler, hasPermissionForShortcut, navigateToShortcutRoute]
  );

  return <ShortcutContext.Provider value={value}>{children}</ShortcutContext.Provider>;
}

export function useKeyboardShortcuts(bindings = {}, options = {}) {
  const ctx = useContext(ShortcutContext);

  useEffect(() => {
    if (!ctx || !bindings || typeof bindings !== 'object') return undefined;
    const unsubscribers = [];
    for (const [action, handler] of Object.entries(bindings)) {
      if (typeof handler === 'function') {
        unsubscribers.push(ctx.registerActionHandler(action, handler, options));
      }
    }
    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [ctx, bindings, options.priority]);

  return ctx || {
    shortcuts: SHORTCUT_REGISTRY,
    helpOpen: false,
    setHelpOpen: () => {},
    openHelp: () => {},
    closeHelp: () => {},
    registerActionHandler: () => () => {},
    hasPermissionForShortcut: () => false,
    navigateToShortcutRoute: () => false,
  };
}
