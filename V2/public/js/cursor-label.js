/* ============================================
   CURSOR LABEL (src/components/CursorLabel.astro)
   Each [data-cursor-label-area] holds a [data-cursor-label] that follows the mouse
   while it is over the area (styles: cursor-label.css).
============================================ */

export function initCursorLabel() {
  const cards = document.querySelectorAll('[data-cursor-label-area]');
  if (!cards.length || !window.matchMedia('(hover: hover)').matches) return;

  cards.forEach((card) => {
    const label = card.querySelector('[data-cursor-label]');
    if (!label) return;

    const follow = (e) => {
      label.style.left = `${e.clientX}px`;
      label.style.top = `${e.clientY}px`;
    };

    card.addEventListener('mouseenter', (e) => {
      follow(e);
      label.classList.add('is-visible');
      document.addEventListener('mousemove', follow);
    });
    card.addEventListener('mouseleave', () => {
      label.classList.remove('is-visible', 'is-pressed');
      document.removeEventListener('mousemove', follow);
    });
    card.addEventListener('mousedown', () => label.classList.add('is-pressed'));
    card.addEventListener('mouseup', () => label.classList.remove('is-pressed'));
  });
}
