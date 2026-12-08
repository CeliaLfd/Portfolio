/* ============================================
   CAROUSEL (src/components/Carousel.astro, src/styles/components/carousel.css)
   - Mouse: drag the list to scroll, items included (a drag doesn't open the
     item under the pointer)
   - Scroll, swipe and arrow keys work natively on the list, snapping on each item
   - The scrubber below shows the position and is a slider: drag or click it
     (mouse, touch), or focus it and use the arrow keys, Page Up/Down, Home, End
============================================ */

const TICKS = 24;
const DRAG_THRESHOLD = 4;

const VALUE_TEXT = {
  en: (current, total) => `Item ${current} of ${total}`,
  fr: (current, total) => `Élément ${current} sur ${total}`,
};

export function initCarousel() {
  document.querySelectorAll('[data-carousel-list]').forEach((track) => {
    const scrubber = track.parentElement.querySelector('[data-carousel-scrubber]');
    initDrag(track);
    initScrubber(track, scrubber);
  });
}

/* ---------- Shared helpers ---------- */

const maxScroll = (track) => Math.max(0, track.scrollWidth - track.clientWidth);

// Scroll position that brings an item to the start of the list (snap position)
function itemScroll(track, item) {
  const padding = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
  const left = track.scrollLeft + item.getBoundingClientRect().left - track.getBoundingClientRect().left - padding;
  return Math.min(maxScroll(track), Math.max(0, left));
}

// Index of the item the list currently stops on
function currentIndex(track) {
  const items = [...track.children];
  if (track.scrollLeft >= maxScroll(track) - 1) return items.length - 1;
  let best = 0;
  let bestDistance = Infinity;
  items.forEach((item, i) => {
    const distance = Math.abs(itemScroll(track, item) - track.scrollLeft);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

/* ---------- Drag the list ---------- */

function initDrag(track) {
  let drag = null;

  // Items are links: without this, pressing one and moving starts the
  // browser's native link drag, which cancels the pointer events
  track.addEventListener('dragstart', (e) => e.preventDefault());

  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, scroll: track.scrollLeft, moved: false };
  });

  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > DRAG_THRESHOLD) {
      drag.moved = true;
      track.classList.add('is-dragging');
      window.getSelection()?.removeAllRanges();
    }
    if (drag.moved) track.scrollLeft = drag.scroll - dx;
  });

  const end = () => {
    if (!drag) return;
    track.classList.remove('is-dragging'); // snapping comes back, the list stops on an item
    // Let the click that ends a drag be cancelled below, then forget the drag
    setTimeout(() => (drag = null));
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  // A drag must not open the item under the pointer
  track.addEventListener(
    'click',
    (e) => {
      if (drag?.moved) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
}

/* ---------- Scrubber: position + slider ---------- */

function initScrubber(track, scrubber) {
  if (!scrubber) return;
  scrubber.replaceChildren(...Array.from({ length: TICKS }, () => document.createElement('i')));
  const ticks = [...scrubber.children];
  const items = () => [...track.children];

  const sync = () => {
    const max = maxScroll(track);
    const k = max > 0 ? track.scrollLeft / max : 0;
    const tick = Math.round(k * (ticks.length - 1));
    ticks.forEach((t, i) => t.classList.toggle('is-current', i === tick));

    const total = items().length;
    const current = currentIndex(track) + 1;
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en';
    scrubber.setAttribute('aria-valuemin', '1');
    scrubber.setAttribute('aria-valuemax', String(total));
    scrubber.setAttribute('aria-valuenow', String(current));
    scrubber.setAttribute('aria-valuetext', VALUE_TEXT[lang](current, total));
  };

  track.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  // The value text follows the language toggle
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  sync();

  // Keyboard: one item at a time, or the ends
  scrubber.addEventListener('keydown', (e) => {
    const last = items().length - 1;
    const index = currentIndex(track);
    const target = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      PageUp: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      PageDown: index + 1,
      Home: 0,
      End: last,
    }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const item = items()[Math.min(last, Math.max(0, target))];
    track.scrollTo({ left: itemScroll(track, item) });
  });

  // Pointer: the position under the pointer, from the first tick to the last
  let dragging = false;

  const scrollTo = (x) => {
    const first = ticks[0].getBoundingClientRect();
    const end = ticks[ticks.length - 1].getBoundingClientRect();
    const width = end.right - first.left;
    const k = width > 0 ? Math.min(1, Math.max(0, (x - first.left) / width)) : 0;
    track.scrollLeft = k * maxScroll(track);
  };

  scrubber.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); // no text selection; focus is given below
    scrubber.focus({ preventScroll: true });
    scrubber.setPointerCapture(e.pointerId);
    dragging = true;
    // No snapping nor smooth scroll while following the pointer
    track.classList.add('is-dragging');
    scrubber.classList.add('is-dragging');
    scrollTo(e.clientX);
  });

  scrubber.addEventListener('pointermove', (e) => {
    if (dragging) scrollTo(e.clientX);
  });

  const release = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging'); // snapping comes back, the list stops on an item
    scrubber.classList.remove('is-dragging');
  };
  scrubber.addEventListener('pointerup', release);
  scrubber.addEventListener('pointercancel', release);
  scrubber.addEventListener('lostpointercapture', release);
}
