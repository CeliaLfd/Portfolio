/* ============================================
   BEFORE / AFTER SLIDER
   Pointer: follows the mouse / finger over the stage.
   Keyboard / screen readers: a visually hidden range input (WCAG 2.1.1).
============================================ */

export function initBeforeAfter() {
  document.querySelectorAll('[data-before-after]').forEach(ba => {
    const stage  = ba.querySelector('[data-before-after-stage]');
    const before = ba.querySelector('[data-before-after-before]');
    const control = ba.querySelector('[data-before-after-control]');
    const range = ba.querySelector('[data-before-after-range]');
    if (!stage || !before) return;

    function setPct(pct) {
      pct = Math.max(6, Math.min(94, pct));
      before.style.width = pct + '%';
      if (range) range.value = Math.round(pct);
    }

    function onMove(e) {
      const rect = stage.getBoundingClientRect();
      setPct((e.clientX - rect.left) / rect.width * 100);
    }

    stage.addEventListener('pointermove', onMove);
    if (range) range.addEventListener('input', () => setPct(Number(range.value)));
    if (control) control.hidden = false;
    setPct(50);
  });
}
