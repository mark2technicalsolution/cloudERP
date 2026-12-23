import { useId, useLayoutEffect, useRef } from 'react';

const scopes = [];
const selector = 'a[href],button,input,select,textarea,[tabindex],[contenteditable="true"]';

function stops(panel) {
  return Array.from(panel.querySelectorAll(selector)).filter(node =>
    node.tabIndex >= 0 && !node.matches(':disabled') && !node.closest('[inert],[aria-hidden="true"]') &&
    node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden'
  );
}

// A nested confirmation owns the keyboard until it returns focus to its opener.
export function useDialogFocus(open, onClose) {
  const ref = useRef(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const panel = ref.current;
    if (!open || !panel) return;
    const opener = document.activeElement;
    scopes.push(panel);
    const focusFirst = () => (stops(panel)[0] || panel).focus({ preventScroll: true });
    if (!panel.contains(opener)) focusFirst();

    function contain(event) {
      if (scopes[scopes.length - 1] !== panel || panel.contains(event.target)) return;
      // Portalled select popups and child dialogs manage their own keyboard.
      if (event.target.closest('[data-custom-select-dropdown],[role="dialog"]')) return;
      focusFirst();
    }
    document.addEventListener('focusin', contain);
    return () => {
      document.removeEventListener('focusin', contain);
      const wasTop = scopes[scopes.length - 1] === panel;
      scopes.splice(scopes.indexOf(panel), 1);
      if (!wasTop) return;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  function onKeyDown(event) {
    const panel = ref.current;
    if (event.defaultPrevented || scopes[scopes.length - 1] !== panel || !panel.contains(event.target)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose?.();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = stops(panel);
    const first = items[0] || panel;
    const last = items[items.length - 1] || panel;
    if (event.target === panel || event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  return { titleId, panelProps: { ref, tabIndex: -1, 'data-focus-scope': '', onKeyDown } };
}
