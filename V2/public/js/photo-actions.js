/* ============================================
   PHOTO ACTIONS (src/components/PhotoActions.astro, src/styles/components/photo-actions.css)
   One surface: its size follows the view it shows (measured), its content
   cross-fades a beat later. Focus goes into the panel and back to the
   button that opened it. Escape or a click outside closes.
   - Share: Copy confirms in place
   - Save: albums toggle, their counts and the note follow
   - Comment: Send is enabled by text, ⌘/Ctrl + Enter sends
============================================ */

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initPhotoActions() {
  document.querySelectorAll('[data-photo-actions]').forEach(setup);
}

function setup(root) {
  const surface = root.querySelector('[data-photo-actions-surface]');
  const views = Object.fromEntries([...root.querySelectorAll('[data-photo-actions-view]')].map((v) => [v.dataset.photoActionsView, v]));
  let current = 'bar';
  let opener = null;

  const fit = () => {
    const view = views[current];
    surface.style.width = `${view.offsetWidth}px`;
    surface.style.height = `${view.offsetHeight}px`;
  };

  // Opened from the keyboard, focus goes to the first control (with its
  // ring); opened with a pointer, to the panel itself (no ring), Tab then
  // reaches the controls
  function show(name, { focus = true, keyboard = false } = {}) {
    current = name;
    // The tabs move with the new panel: hide the tooltip, the cursor stays warm
    hideTooltip();
    Object.entries(views).forEach(([key, view]) => {
      view.classList.toggle('is-active', key === name);
      view.inert = key !== name;
    });
    surface.classList.toggle('is-open', name !== 'bar');
    root.querySelectorAll('[data-photo-actions-tab]').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.photoActionsOpen === name)));
    fit();
    if (!focus) return;
    const view = views[name];
    const target = keyboard
      ? view.querySelector('[data-photo-actions-autofocus]:not([hidden])') || view.querySelector('button, input, textarea')
      : view.querySelector('textarea') || view;
    setTimeout(() => target?.focus({ preventScroll: true }), reduceMotion() ? 0 : 160);
  }

  // Tab tooltips: the first waits TOOLTIP_DELAY so a cursor passing through
  // shows nothing; while the cursor stays on the tabs, the next ones show at
  // once. Keyboard focus shows it at once too
  const tooltip = root.querySelector('[data-photo-actions-tooltip]');
  const TOOLTIP_DELAY = 500;
  const TOOLTIP_GAP = 8;
  let tooltipTimer = 0;
  let warm = false;
  let hovered = null;

  function showTooltip(tab, instant) {
    const t = tab.getBoundingClientRect();
    const r = root.getBoundingClientRect();
    tooltip.textContent = tab.getAttribute('aria-label');
    tooltip.style.left = `${t.left - r.left + t.width / 2}px`;
    tooltip.style.top = `${t.top - r.top - TOOLTIP_GAP}px`;
    tooltip.classList.toggle('is-instant', instant);
    tooltip.classList.add('is-visible');
  }

  function hideTooltip() {
    clearTimeout(tooltipTimer);
    tooltip?.classList.remove('is-visible');
  }

  if (tooltip) {
    root.addEventListener('pointerover', (e) => {
      const tab = e.target.closest('[data-photo-actions-tab]');
      if (!tab || tab === hovered || e.pointerType === 'touch') return;
      hovered = tab;
      clearTimeout(tooltipTimer);
      if (warm) return showTooltip(tab, true);
      tooltipTimer = setTimeout(() => {
        warm = true;
        showTooltip(tab, false);
      }, TOOLTIP_DELAY);
    });
    root.querySelectorAll('[data-photo-actions-tabs]').forEach((group) => group.addEventListener('pointerleave', () => {
      hovered = null;
      warm = false;
      hideTooltip();
    }));
    root.addEventListener('focusin', (e) => {
      const tab = e.target.closest('[data-photo-actions-tab]');
      if (tab?.matches(':focus-visible')) showTooltip(tab, true);
    });
    root.addEventListener('focusout', (e) => {
      if (e.target.closest('[data-photo-actions-tab]') && !hovered) hideTooltip();
    });
  }

  function close() {
    if (current === 'bar') return;
    show('bar', { focus: false });
    root.querySelector(`[data-photo-actions-bar] [data-photo-actions-open="${opener}"]`)?.focus({ preventScroll: true });
  }

  root.addEventListener('click', (e) => {
    const open = e.target.closest('[data-photo-actions-open]');
    if (open) {
      if (current === 'bar') opener = open.dataset.photoActionsOpen;
      // A click fired by Enter or Space has no pointer detail
      show(open.dataset.photoActionsOpen, { keyboard: e.detail === 0 });
    }
    if (e.target.closest('[data-photo-actions-close]')) close();
  });

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || current === 'bar') return;
    e.preventDefault();
    close();
  });

  document.addEventListener('pointerdown', (e) => {
    if (current !== 'bar' && !surface.contains(e.target)) close();
  });

  // Share
  const copy = root.querySelector('[data-photo-actions-copy]');
  let copyTimer = 0;
  copy?.addEventListener('click', () => {
    navigator.clipboard?.writeText(copy.dataset.photoActionsCopy).catch(() => {});
    copy.classList.add('is-done');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => copy.classList.remove('is-done'), 1600);
  });

  // Save
  const list = root.querySelector('[data-photo-actions-albums]');
  const note = root.querySelector('[data-photo-actions-note]');

  const updateNote = () => {
    const n = list.querySelectorAll('[aria-pressed="true"]').length;
    note.textContent = n ? `Saved in ${n} album${n > 1 ? 's' : ''}` : 'Not saved yet';
  };

  list?.addEventListener('click', (e) => {
    const item = e.target.closest('[data-photo-actions-item]');
    if (!item) return;
    const on = item.getAttribute('aria-pressed') !== 'true';
    item.setAttribute('aria-pressed', String(on));
    const count = item.querySelector('[data-photo-actions-count]');
    count.textContent = String(Number(count.textContent) + (on ? 1 : -1));
    updateNote();
  });

  // Comment
  const panel = views.comment;
  const field = root.querySelector('[data-photo-actions-comment]');
  const send = root.querySelector('[data-photo-actions-send]');
  const sent = root.querySelector('[data-photo-actions-sent]');

  field?.addEventListener('input', () => (send.disabled = !field.value.trim()));
  field?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !send.disabled) send.click();
  });

  send?.addEventListener('click', () => {
    send.classList.add('is-busy');
    send.disabled = true;
    setTimeout(() => {
      send.classList.remove('is-busy');
      panel.classList.add('is-sent');
      sent.hidden = false;
      fit();
      setTimeout(() => {
        close();
        setTimeout(() => {
          panel.classList.remove('is-sent');
          sent.hidden = true;
          field.value = '';
        }, 450);
      }, 1100);
    }, 700);
  });

  show('bar', { focus: false });
  document.fonts?.ready.then(fit);
  new ResizeObserver(fit).observe(views.bar);
}
