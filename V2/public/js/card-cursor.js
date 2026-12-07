/* ============================================
   CURSOR LABEL — project frames (src/components/ProjectFrame.astro)
   Each [data-card-cursor] holds a [data-card-cursor-label] that follows the mouse
   while it is over the card (styles: project-frame.css).
============================================ */

export function initCardCursor() {
  const cards = document.querySelectorAll('[data-card-cursor]');
  if (!cards.length || !window.matchMedia('(hover: hover)').matches) return;

  cards.forEach((card) => {
    const label = card.querySelector('[data-card-cursor-label]');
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
