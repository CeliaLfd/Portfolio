/* ============================================
   CAMERA GLYPH (src/components/CameraGlyph.astro, src/styles/components/camera.css)
   setupCamera(button, { onShot }):
   hover half-closes the aperture; click presses the shutter, closes the
   aperture, fires the flash, calls onShot(), then reopens.
   With reduced motion: no animation, onShot() still runs.
============================================ */

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = (k) => 1 - (1 - k) ** 3;
const easeInOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

export function setupCamera(button, { onShot } = {}) {
  const svg = button?.querySelector('[data-camera-glyph]');
  const blades = button ? [...button.querySelectorAll('[data-blade]')] : [];
  if (!svg || blades.length !== 6) return;

  // Geometry comes from CameraGlyph.astro, so both sides stay in sync
  const cx = Number(svg.dataset.cx);
  const cy = Number(svg.dataset.cy);
  const housing = Number(svg.dataset.housing);
  const OPEN = { r: Number(svg.dataset.open), phi: 0 };
  const HALF = { r: OPEN.r * 0.65, phi: 0.35 };
  const SHUT = { r: 1.2, phi: 0.8 };

  let state = { ...OPEN };
  let raf = 0;
  let busy = false;
  let flashTimer = 0;

  // Six blades: each edge of the inner hexagon, extended to the housing circle
  const draw = ({ r, phi }) => {
    const v = [...Array(6)].map((_, k) => {
      const a = phi + (k * Math.PI) / 3 - Math.PI / 2;
      return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
    });
    blades.forEach((line, k) => {
      const a = v[k];
      const b = v[(k + 1) % 6];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      const ox = a.x - cx;
      const oy = a.y - cy;
      const proj = ox * ux + oy * uy;
      const t = -proj + Math.sqrt(proj * proj - (ox * ox + oy * oy - housing * housing));
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', a.x + ux * t);
      line.setAttribute('y2', a.y + uy * t);
    });
    state = { r, phi };
  };

  const tween = (to, ms, ease, done) => {
    const from = { ...state };
    const start = performance.now();
    cancelAnimationFrame(raf);
    const step = (now) => {
      const k = Math.min(1, (now - start) / ms);
      const e = ease(k);
      draw({ r: from.r + (to.r - from.r) * e, phi: from.phi + (to.phi - from.phi) * e });
      if (k < 1) raf = requestAnimationFrame(step);
      else done?.();
    };
    raf = requestAnimationFrame(step);
  };

  // Hover: the aperture half-closes, then reopens
  button.addEventListener('pointerenter', () => {
    if (!busy && !reduceMotion()) tween(HALF, 380, easeOut);
  });
  button.addEventListener('pointerleave', () => {
    if (!busy && !reduceMotion()) tween(OPEN, 420, easeOut);
  });

  // Click: button down, aperture closes, flash + onShot, aperture reopens
  button.addEventListener('click', () => {
    if (busy) return;
    if (reduceMotion()) {
      onShot?.();
      return;
    }
    busy = true;
    button.classList.add('is-pressed');
    tween(SHUT, 140, easeInOut, () => {
      button.classList.remove('is-flashing');
      void button.offsetWidth; // restart the burst on repeated shots
      button.classList.add('is-flashing');
      // The flash window goes back to normal 1 s after the shot
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => button.classList.remove('is-flashing'), 1000);
      onShot?.();
      setTimeout(() => {
        button.classList.remove('is-pressed');
        const rest = button.matches(':hover') ? HALF : OPEN;
        tween(rest, 320, easeOut, () => (busy = false));
      }, 90);
    });
  });
}
