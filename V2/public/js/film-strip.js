/* ============================================
   FILM STRIP (src/components/FilmStrip.astro, src/styles/components/film-strip.css)
   - Mouse: drag to advance the film (a drag doesn't open the project)
   - Scroll, swipe and arrow keys work natively, snapping on each frame
   - The scrubber below shows where we are on the strip
============================================ */

const TICKS = 24;

export function initFilmStrip() {
  document.querySelectorAll('[data-film-track]').forEach((track) => {
    const scrubber = track.parentElement.querySelector('[data-film-scrubber]');
    initScrubber(track, scrubber);
    initDrag(track);
  });
}

function initScrubber(track, scrubber) {
  if (!scrubber) return;
  scrubber.replaceChildren(...Array.from({ length: TICKS }, () => document.createElement('i')));
  const ticks = [...scrubber.children];

  const sync = () => {
    const max = track.scrollWidth - track.clientWidth;
    const k = max > 0 ? track.scrollLeft / max : 0;
    const current = Math.round(k * (ticks.length - 1));
    ticks.forEach((tick, i) => tick.classList.toggle('is-current', i === current));
  };

  track.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}

function initDrag(track) {
  let drag = null;

  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, scroll: track.scrollLeft, moved: false };
  });

  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 4) {
      drag.moved = true;
      track.classList.add('is-dragging');
    }
    if (drag.moved) track.scrollLeft = drag.scroll - dx;
  });

  window.addEventListener('pointerup', () => {
    if (!drag) return;
    track.classList.remove('is-dragging'); // snapping comes back, the film stops on a frame
    // Let the click that ends a drag be cancelled below, then forget the drag
    setTimeout(() => (drag = null));
  });

  // A drag must not open the project under the pointer
  track.addEventListener(
    'click',
    (e) => {
      if (drag?.moved) e.preventDefault();
    },
    true,
  );
}
