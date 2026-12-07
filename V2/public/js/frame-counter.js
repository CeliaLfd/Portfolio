/* ============================================
   FRAME COUNTER (header, home page only)
   Each home section carries data-frame="01"…; the counter in the header
   rolls (odometer.js) to the section being read.
============================================ */

import { createOdometer } from './odometer.js';

export function initFrameCounter() {
  const counter = document.querySelector('[data-frame-counter]');
  const value = counter?.querySelector('[data-frame-counter-value]');
  const total = counter?.querySelector('[data-frame-counter-total]');
  const sections = [...document.querySelectorAll('[data-frame]')];
  if (!counter || !value || !sections.length) return;

  counter.hidden = false;
  total.textContent = String(sections.length).padStart(2, '0');
  const odometer = createOdometer(value);
  odometer.set(sections[0].dataset.frame);

  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) odometer.set(entry.target.dataset.frame);
      }),
    // A section counts once it crosses the middle of the screen
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((section) => io.observe(section));
}
