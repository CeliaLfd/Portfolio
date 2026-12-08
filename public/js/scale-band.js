/* ============================================
   SCALE BAND (2,000 → 10× → 20,000+)
   Numbers roll like an odometer (odometer.js), from zeros to their value,
   while the grids light up.
============================================ */

import { createOdometer } from './odometer.js';

export function initScaleBand() {
  const bands = document.querySelectorAll('[data-scale-band]');
  if (!bands.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  // Each number (EN and FR versions) starts at zeros, same layout as its value
  const counter = (el) => {
    const value = el.textContent.trim();
    const odometer = createOdometer(el, { label: value });
    odometer.set(value.replace(/\d/g, '0'));
    return () => odometer.set(value);
  };

  function lightGrid(grid, delayStep) {
    [...grid.querySelectorAll('span')].filter((cell) => cell.classList.contains('is-on')).forEach((cell, i) => {
      const row = Math.floor(i / 10);
      const col = i % 10;
      cell.style.transitionDelay = `${(row + col) * delayStep}ms`;
      cell.classList.add('is-lit');
    });
  }

  bands.forEach((band) => {
    const before = band.querySelector('[data-scale-band-side="before"]');
    const after = band.querySelector('[data-scale-band-side="after"]');
    const x = band.querySelector('[data-scale-band-multiplier]');
    const rollBefore = [...before.querySelectorAll('[data-count]')].map(counter);
    const rollAfter = [...after.querySelectorAll('[data-count]')].map(counter);

    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();

      lightGrid(before.querySelector('[data-scale-band-grid]'), 40);
      rollBefore.forEach((roll) => roll());

      setTimeout(() => x.classList.add('is-lit'), 900);

      setTimeout(() => {
        lightGrid(after.querySelector('[data-scale-band-grid]'), 35);
        rollAfter.forEach((roll) => roll());
      }, 1300);
    }, { threshold: 0.4 });

    io.observe(band);
  });
}
