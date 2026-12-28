const CONTROL_SELECTOR = 'button,input,select,textarea,a,[tabindex]';

// Diffed control-lock synchronization for the practice game iframe.
// Unchanged controls perform zero DOM attribute/class writes so repeated
// step/spotlight renders do not trigger MutationRecord storms.
export function createControlLockPainter() {
  const lockedControls = new WeakSet();

  return function syncControlLocks(doc, allowedSelectors = [], { tableOpen = false } = {}) {
    if (!doc) return;
    const nextAllowed = new Set();
    const unlockedAncestors = new Set();

    for (const selector of allowedSelectors) {
      for (const control of doc.querySelectorAll(selector)) {
        nextAllowed.add(control);
        for (let host = control.parentElement; host; host = host.parentElement) {
          unlockedAncestors.add(host);
        }
      }
    }

    for (const control of doc.querySelectorAll(CONTROL_SELECTOR)) {
      if (nextAllowed.has(control) || control.closest('reveal-overlay')) continue;

      // The open battle table is the production replay: its own controls stay live.
      if (tableOpen && control.closest('app-craps-table')) {
        if (control.classList.contains('tutorial-locked')) {
          control.classList.remove('tutorial-locked');
          if (control.hasAttribute('aria-disabled')) control.removeAttribute('aria-disabled');
          if (control.tabIndex !== 0) control.tabIndex = 0;
        }
        lockedControls.delete(control);
        continue;
      }

      // A focusable tile around an allowed control (a revealed quadrant) must not read as disabled.
      if (unlockedAncestors.has(control)) {
        if (control.classList.contains('tutorial-locked')) control.classList.remove('tutorial-locked');
        if (control.classList.contains('tutorial-enabled')) control.classList.remove('tutorial-enabled');
        if (control.hasAttribute('aria-disabled')) control.removeAttribute('aria-disabled');
        if (control.tabIndex !== -1) control.tabIndex = -1;
        lockedControls.delete(control);
        continue;
      }

      if (
        !lockedControls.has(control)
        || !control.classList.contains('tutorial-locked')
        || control.classList.contains('tutorial-enabled')
        || control.tabIndex !== -1
        || control.getAttribute('aria-disabled') !== 'true'
      ) {
        if (!control.classList.contains('tutorial-locked')) control.classList.add('tutorial-locked');
        if (control.classList.contains('tutorial-enabled')) control.classList.remove('tutorial-enabled');
        if (control.tabIndex !== -1) control.tabIndex = -1;
        if (control.getAttribute('aria-disabled') !== 'true') control.setAttribute('aria-disabled', 'true');
        lockedControls.add(control);
      }
    }

    for (const control of nextAllowed) {
      lockedControls.delete(control);
      if (control.classList.contains('tutorial-locked')) control.classList.remove('tutorial-locked');
      if (!control.classList.contains('tutorial-enabled')) control.classList.add('tutorial-enabled');
      if (control.hasAttribute('disabled')) control.removeAttribute('disabled');
      if (control.disabled) control.disabled = false;
      if (control.hasAttribute('data-write-locked')) control.removeAttribute('data-write-locked');
      if (control.hasAttribute('aria-disabled')) control.removeAttribute('aria-disabled');
      if (control.tabIndex !== 0) control.tabIndex = 0;
      for (let host = control.parentElement?.closest('.tutorial-locked'); host; host = host.parentElement?.closest('.tutorial-locked')) {
        host.classList.remove('tutorial-locked');
        if (host.hasAttribute('aria-disabled')) host.removeAttribute('aria-disabled');
        lockedControls.delete(host);
      }
    }
  };
}
