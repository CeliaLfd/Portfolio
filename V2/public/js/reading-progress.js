/* ============================================
   READING PROGRESS (src/components/ReadingProgress.astro, home page only)
   Each home section carries data-reading-progress-step="01"…; the counter
   in the header rolls (odometer.js) to the section being read.
============================================ */

import { createOdometer } from './odometer.js';

export function initReadingProgress() {
  const counter = document.querySelector('[data-reading-progress]');
  const value = counter?.querySelector('[data-reading-progress-value]');
  const total = counter?.querySelector('[data-reading-progress-total]');
  const sections = [...document.querySelectorAll('[data-reading-progress-step]')];
  if (!counter || !value || !sections.length) return;

  counter.hidden = false;
  total.textContent = String(sections.length).padStart(2, '0');
  const odometer = createOdometer(value);
  odometer.set(sections[0].dataset.readingProgressStep);

  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) odometer.set(entry.target.dataset.readingProgressStep);
      }),
    // A section counts once it crosses the middle of the screen
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((section) => io.observe(section));
}
