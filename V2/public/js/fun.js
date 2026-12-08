/* ============================================
   FUN — "Through my lens" page (src/pages/fun.astro, src/styles/pages/fun.css)
   1. Photos fade in over their dominant color once loaded
   2. Frame counter rolls like a camera counter when the filter changes
   3. Camera (camera.js): each shot triggers a focus pull on the photos
   4. Autofocus frame follows the mouse over photos
============================================ */

import { setupCamera } from './camera.js';
import { createOdometer } from './odometer.js';

export function initFun() {
  const page = document.querySelector('[data-fun]');
  if (!page) return;
  initFadeIn(page);
  initFrameCounter(page);
  initCamera(page);
  initAutofocus(page);
}

/* ---------- 1. Fade-in ---------- */

function initFadeIn(page) {
  page.querySelectorAll('[data-fun-photo]').forEach((item) => {
    const img = item.querySelector('img');
    if (!img) return;
    const done = () => item.classList.add('is-loaded');
    if (img.complete) done(); // cached, or already failed: never leave it hidden
    else {
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    }
  });
}

/* ---------- 2. Frame counter ---------- */

function initFrameCounter(page) {
  const counter = page.querySelector('[data-fun-number]');
  const radios = page.querySelectorAll('[data-fun-filter] input[type="radio"]');
  const photos = [...page.querySelectorAll('[data-fun-photo]')];
  if (!counter || !radios.length) return;

  // Rolling digits (odometer.js); screen readers hear the label, not the strips
  const odometer = createOdometer(counter);
  const render = (n) => {
    odometer.set(String(n).padStart(2, '0')); // two digits, like a camera display
    odometer.label.textContent = String(n);
  };

  const count = (theme) =>
    theme === 'all' ? photos.length : photos.filter((p) => p.dataset.theme === theme).length;

  render(photos.length);
  // Live region set after the first render, so nothing is announced on load;
  // the whole line is read ("7 frames"), not just the number
  const line = counter.closest('[data-fun-counter]') || counter;
  line.setAttribute('aria-live', 'polite');
  line.setAttribute('aria-atomic', 'true');
  radios.forEach((radio) =>
    radio.addEventListener('change', () => radio.checked && render(count(radio.value))),
  );
}

/* ---------- 3. Camera: shutter + focus pull (camera itself in camera.js) ---------- */

function initCamera(page) {
  const camera = page.querySelector('[data-fun-camera]');
  const grid = page.querySelector('[data-fun-grid]');
  if (!camera || !grid) return;
  // On each shot the photos go soft for an instant, then snap back into focus
  setupCamera(camera, {
    onShot: () => {
      grid.classList.add('is-refocusing');
      setTimeout(() => grid.classList.remove('is-refocusing'), 260);
    },
  });
}

/* ---------- 4. Autofocus frame ---------- */

function initAutofocus(page) {
  const frame = page.querySelector('[data-fun-autofocus]');
  const grid = page.querySelector('[data-fun-grid]');
  // Mouse only: no cursor to replace on touch screens
  if (!frame || !grid || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  page.classList.add('has-autofocus');
  let x = 0;
  let y = 0;
  let raf = 0;
  let timers = [];

  const place = () => {
    frame.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    raf = 0;
  };

  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  grid.addEventListener('pointermove', (e) => {
    x = e.clientX;
    y = e.clientY;
    if (!raf) raf = requestAnimationFrame(place);
  });

  grid.querySelectorAll('[data-fun-photo] img').forEach((img) => {
    img.addEventListener('pointerenter', () => {
      clearTimers();
      frame.className = 'fun-autofocus is-visible is-hunting';
      timers.push(setTimeout(() => (frame.className = 'fun-autofocus is-visible'), 180));
      timers.push(setTimeout(() => (frame.className = 'fun-autofocus is-visible is-locked'), 420));
    });
    img.addEventListener('pointerleave', () => {
      clearTimers();
      frame.className = 'fun-autofocus';
    });
  });
}
