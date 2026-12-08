/* ============================================
   LANGUAGE TOGGLE
   Visible text: .en / .fr spans, shown by <html lang> (base.css).
   Attributes: data-alt-fr → alt, data-label-fr → aria-label,
   <title data-fr> → document.title (WCAG 3.1.2). The English value is
   kept in data-alt-en / data-label-en / data-en on the first swap.
============================================ */

const ATTRS = [
  { selector: '[data-alt-fr]', attr: 'alt', fr: 'altFr', en: 'altEn' },
  { selector: '[data-label-fr]', attr: 'aria-label', fr: 'labelFr', en: 'labelEn' },
];

function translateAttributes(lang) {
  ATTRS.forEach(({ selector, attr, fr, en }) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (!(en in el.dataset)) el.dataset[en] = el.getAttribute(attr) || '';
      el.setAttribute(attr, lang === 'fr' ? el.dataset[fr] : el.dataset[en]);
    });
  });

  const title = document.querySelector('title[data-fr]');
  if (title) {
    if (!('en' in title.dataset)) title.dataset.en = title.textContent;
    document.title = lang === 'fr' ? title.dataset.fr : title.dataset.en;
  }
}

export function setLang(lang) {
  // Shows the .en or .fr text (base.css); screen readers also pick their
  // pronunciation from it (WCAG 3.1.1)
  document.documentElement.lang = lang;

  document.querySelectorAll('button[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.lang === lang ? 'true' : 'false');
  });

  translateAttributes(lang);

  try { localStorage.setItem('portfolio-lang', lang); } catch (e) {}
}

export function initLang() {
  let saved = 'en';
  try { saved = localStorage.getItem('portfolio-lang') || 'en'; } catch (e) {}
  setLang(saved);
}
