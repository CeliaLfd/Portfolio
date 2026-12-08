/* ============================================
   PHOTO GALLERY (src/components/PhotoGallery.astro, src/styles/components/photo-gallery.css)
   - With a camera (data-photo-gallery-camera): blank papers, each shot develops the
     next one (photo-gallery-develop.js)
   - Without: the prints are already there
   Either way, a print can be dragged around and comes to the front.
============================================ */

import { createDevelop, makeDraggable } from './photo-gallery-develop.js';
import { setupCamera } from './camera.js';

export function initPhotoGallery() {
  document.querySelectorAll('[data-photo-gallery]').forEach((table) => {
    const prints = [...table.querySelectorAll('[data-photo-gallery-item]')];
    const camera = table.querySelector('[data-photo-gallery-camera]');
    if (!prints.length) return;

    if (!camera) {
      let layer = 1;
      const toFront = (el) => (el.style.zIndex = String(++layer));
      prints.forEach((print) => makeDraggable(print, toFront));
      return;
    }

    const hint = table.querySelector('[data-photo-gallery-hint]');
    if (hint) drawWhenSeen(hint);

    const count = table.querySelector('[data-photo-gallery-count]');
    const develop = createDevelop({ prints, count });

    develop.renderCount();
    // Live region set after the first count, so nothing is announced on load
    count?.setAttribute('aria-live', 'polite');
    setupCamera(camera, { onShot: () => develop.shoot() });
  });
}

// The handwritten note next to the camera writes itself once in view
function drawWhenSeen(hint) {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      hint.classList.add('is-drawn');
      io.disconnect();
    },
    { threshold: 0.8 },
  );
  io.observe(hint);
}
