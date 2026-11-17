/* ============================================
   ABOUT — ONE MORE THING (src/pages/about.astro, section 6)
   Each camera shot (camera.js) develops the next blank paper (about.css).
   Prints can be dragged; after the last one, the link to /fun appears.
============================================ */

import { setupCamera } from './camera.js';

export function initAboutShots() {
  const section = document.querySelector('[data-about-shots]');
  if (!section) return;

  const camera = section.querySelector('[data-about-camera]');
  const prints = [...section.querySelectorAll('[data-print]')];
  const count = section.querySelector('[data-about-count]');
  const more = section.querySelector('[data-about-more]');
  if (!camera || !prints.length || !count || !more) return;

  let next = 0;
  let layer = 1;
  const toFront = (el) => (el.style.zIndex = ++layer);

  const renderCount = () => {
    const left = prints.length - next;
    count.innerHTML = left
      ? `<span class="en">${left} ${left > 1 ? 'prints' : 'print'} left</span>` +
        `<span class="fr">${left} ${left > 1 ? 'tirages restants' : 'tirage restant'}</span>`
      : '<span class="en">That was the last print.</span>' +
        '<span class="fr">C’était le dernier tirage.</span>';
  };

  more.hidden = true;
  renderCount();
  // Live region set after the first count, so nothing is announced on load
  count.setAttribute('aria-live', 'polite');

  setupCamera(camera, {
    onShot: () => {
      if (next >= prints.length) return;
      const print = prints[next++];
      print.classList.add('is-out');
      toFront(print);
      renderCount();
      if (next === prints.length) more.hidden = false;
    },
  });

  prints.forEach((print) => makeDraggable(print, toFront));
}

/* Drag with the pointer: the offset is kept in --dx / --dy (about.css) */
function makeDraggable(el, toFront) {
  let start = null;

  el.addEventListener('pointerdown', (e) => {
    if (!el.classList.contains('is-out') && document.documentElement.classList.contains('js')) return;
    el.setPointerCapture(e.pointerId);
    const dx = parseFloat(el.style.getPropertyValue('--dx')) || 0;
    const dy = parseFloat(el.style.getPropertyValue('--dy')) || 0;
    start = { x: e.clientX - dx, y: e.clientY - dy };
    toFront(el);
  });

  el.addEventListener('pointermove', (e) => {
    if (!start) return;
    el.style.setProperty('--dx', `${e.clientX - start.x}px`);
    el.style.setProperty('--dy', `${e.clientY - start.y}px`);
  });

  const end = () => (start = null);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
