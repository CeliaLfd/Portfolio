/* ============================================
   BACK LINK ("← Work" on case study pages, [data-back-link])
   Coming from the Work page, the link goes back in history instead of
   loading the page again: the visitor finds Work where they left it, and the
   cover shrinks back into its own card (transitions.css).
   Otherwise (direct visit, new tab), it stays a normal link.
============================================ */

export function initBackLink() {
  document.querySelectorAll('[data-back-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!document.referrer || history.length < 2) return;
      const from = new URL(document.referrer);
      const to = new URL(link.href);
      if (from.origin !== to.origin || from.pathname !== to.pathname) return;
      e.preventDefault();
      history.back();
    });
  });
}
