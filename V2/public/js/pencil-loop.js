/* ============================================
   PENCIL LOOP (src/components/PencilLoop.astro, src/styles/components/pencil-loop.css)
   The loop stretches with its text and keeps a constant stroke width, so
   its dash length lives in screen pixels: measure it on screen (--length),
   then draw it once the text is in view.
============================================ */

export function initPencilLoops() {
  const loops = [...document.querySelectorAll('[data-pencil-loop]')];
  if (!loops.length) return;

  const measure = () =>
    loops.forEach((loop) => {
      const path = loop.querySelector('path');
      const matrix = path?.getScreenCTM();
      if (!matrix || !loop.offsetWidth) return; // hidden (other language)
      const total = path.getTotalLength();
      let previous = null;
      let length = 0;
      for (let i = 0; i <= 80; i++) {
        const point = path.getPointAtLength((total * i) / 80).matrixTransform(matrix);
        if (previous) length += Math.hypot(point.x - previous.x, point.y - previous.y);
        previous = point;
      }
      path.style.setProperty('--length', String(Math.ceil(length) + 4));
    });

  measure();
  document.fonts?.ready.then(measure);
  window.addEventListener('resize', measure);
  // The other language's loop gets measured once it is shown
  new MutationObserver(measure).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-drawn');
        io.unobserve(entry.target);
      }),
    { threshold: 0.8 },
  );
  loops.forEach((loop) => io.observe(loop));
}
