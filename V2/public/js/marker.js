/* ============================================
   MARKER — the stroke under a subsection title (subsection.css),
   drawn when the title enters view
============================================ */

export function initMarkers() {
  const titles = document.querySelectorAll('[data-marker]');
  if (!titles.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-lit');
      io.unobserve(entry.target);
    });
  }, { threshold: 1, rootMargin: '0px 0px -15% 0px' });

  titles.forEach((t) => io.observe(t));
}
