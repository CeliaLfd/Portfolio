/* ============================================
   NEEDS LENS (Data Explorer: business / researcher view)
============================================ */

export function initNeedsLens() {
  document.querySelectorAll('[data-needs-lens]').forEach((block) => {
    const stage = block.querySelector('[data-needs-lens-stage]');
    const notes = block.querySelector('[data-needs-lens-notes]');
    const cards = block.querySelectorAll('[data-needs-lens-card]');
    if (!stage || !cards.length) return;

    let current = null;

    function set(need) {
      current = need;
      // State of the stage: which need is highlighted
      stage.classList.toggle('is-business', need === 'business');
      stage.classList.toggle('is-users', need === 'users');
      cards.forEach((c) => {
        const on = c.dataset.needsLensNeed === need;
        c.classList.toggle('is-active', on);
        c.querySelector('[data-needs-lens-toggle]')?.setAttribute('aria-pressed', String(on));
      });
    }

    // The card's button is stretched over the card, so this catches keyboard and mouse
    cards.forEach((c) => c.addEventListener('click', () => set(c.dataset.needsLensNeed)));

    // Announce the note that appears, but only after the automatic first lens
    function announceChanges() {
      if (notes) notes.setAttribute('aria-live', 'polite');
    }

    // First lens lights up when the screenshot comes into view
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) { set('business'); announceChanges(); return; }
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      if (!current) set('business');
      announceChanges();
    }, { threshold: 0.5 });
    io.observe(stage);
  });
}
