/* ============================================
   SITE LOGO (src/components/SiteLogo.astro, src/styles/components/site-logo.css)
   On hover / keyboard focus, the tag shows the selection's real size
   (Figma), then the element name (DevTools)
============================================ */

export function initSiteLogo() {
  const logo = document.querySelector('[data-site-logo]');
  const frame = logo?.querySelector('[data-site-logo-selection]');
  const tag = logo?.querySelector('[data-site-logo-tag]');
  if (!frame || !tag) return;

  let timer = 0;

  const inspect = () => {
    // offset sizes ignore the frame's scale-in, so the numbers are final
    tag.textContent = `${frame.offsetWidth} × ${frame.offsetHeight}`;
    clearTimeout(timer);
    timer = setTimeout(() => (tag.textContent = 'a.site-logo'), 600);
  };
  const stop = () => clearTimeout(timer);

  logo.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && inspect());
  logo.addEventListener('pointerleave', stop);
  logo.addEventListener('focus', () => logo.matches(':focus-visible') && inspect());
  logo.addEventListener('blur', stop);
}
