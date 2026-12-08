/* ============================================
   ABOUT STACK (src/components/AboutStack.astro)
   While a card covers the one before it, the covered card shrinks to 95 %
   (--about-stack-scale). From --breakpoint-mobile up, without reduced motion:
   below, the cards are not sticky and keep their size.
============================================ */

const SHRINK = 0.05;

export function initAboutStack() {
  const stack = document.querySelector('[data-about-stack]');
  const cards = stack ? [...stack.querySelectorAll('[data-about-stack-card]')] : [];
  if (cards.length < 2) return;

  const breakpoint = getComputedStyle(document.documentElement)
    .getPropertyValue('--breakpoint-mobile').trim() || '750px';
  const stacked = window.matchMedia(`(min-width: ${breakpoint}) and (prefers-reduced-motion: no-preference)`);
  let frame = 0;

  function update() {
    frame = 0;
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next || !stacked.matches) {
        card.style.removeProperty('--about-stack-scale');
        return;
      }
      const covered = card.getBoundingClientRect();
      // 0 while the next card is a full card height away, 1 once it lies on this one
      const progress = Math.min(Math.max(1 - (next.getBoundingClientRect().top - covered.top) / covered.height, 0), 1);
      card.style.setProperty('--about-stack-scale', String(1 - SHRINK * progress));
    });
  }

  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  stacked.addEventListener('change', update);
  update();
}
