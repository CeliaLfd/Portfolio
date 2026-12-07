/* ============================================
   DOUBLE EXPOSURE (src/components/DoubleExposure.astro,
   src/styles/double-exposure.css)
   - The range moves the boundary between the Figma and code layers (--x)
   - Token values are read from the current ambiance, never written by
     hand, and refreshed when the ambiance changes
   - Small screens start on the Figma side
   - Istanbul: the ferry leans into its crossing, then rights itself
============================================ */

// "#b3261e" → "#B3261E", "8px" → "8"
const format = (value) => (value.startsWith('#') ? value.toUpperCase() : value.replace(/px$/, ''));

function renderTokens(exposure) {
  const root = document.documentElement;
  // The demo's tokens live on the component and point to the ambiance's
  const styles = getComputedStyle(exposure);
  exposure.querySelectorAll('[data-token-value]').forEach((el) => {
    el.textContent = el.dataset.tokenValue
      .split(' ')
      .map((name) => format(styles.getPropertyValue(name).trim()))
      .join(' · ');
  });
  exposure.querySelectorAll('[data-exposure-ambiance]').forEach((el) => (el.textContent = root.dataset.ambiance));
}

export function initDoubleExposure() {
  document.querySelectorAll('[data-double-exposure]').forEach((exposure) => {
    const range = exposure.querySelector('[data-exposure-range]');
    const ferry = exposure.querySelector('[data-exposure-ferry]');
    if (!range) return;

    renderTokens(exposure);
    document.addEventListener('ambiancechange', () => renderTokens(exposure));

    // Small screens can't show half of each side: start on the Figma side,
    // with a sliver of code to drag in
    if (window.matchMedia('(max-width: 749px)').matches) {
      range.value = '88';
      exposure.style.setProperty('--x', '88%');
    }

    let last = Number(range.value);
    let settle = 0;

    range.addEventListener('input', () => {
      const x = Number(range.value);
      exposure.style.setProperty('--x', `${x}%`);
      if (!ferry) return;
      const tilt = Math.max(-9, Math.min(9, (x - last) * 1.5));
      last = x;
      ferry.style.setProperty('--tilt', `${tilt}deg`);
      clearTimeout(settle);
      settle = setTimeout(() => ferry.style.setProperty('--tilt', '0deg'), 120);
    });
  });
}
