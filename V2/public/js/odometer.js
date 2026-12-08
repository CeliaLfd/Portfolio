/* ============================================
   ODOMETER (src/styles/components/odometer.css)
   createOdometer(el): el's content becomes a rolling counter.
   set(text) rolls each digit to its value in text; separators and signs
   (",", " ", "+") are shown as they are.
   Screen readers get the plain text (the label), the strips are hidden.
   Options: label (string) fixes what screen readers hear; otherwise the
   label follows set().
============================================ */

export function createOdometer(el, { label } = {}) {
  const sr = document.createElement('span');
  sr.className = 'visually-hidden';
  if (label) sr.textContent = label;
  const odo = document.createElement('span');
  odo.className = 'odometer';
  odo.setAttribute('aria-hidden', 'true');
  el.replaceChildren(sr, odo);

  let shape = null;

  // One window per digit, rebuilt only when the layout changes (more digits…)
  const build = (text) => {
    let i = 0;
    odo.replaceChildren(
      ...[...text].map((ch) => {
        if (!/\d/.test(ch)) {
          const still = document.createElement('span');
          still.textContent = ch;
          return still;
        }
        const digit = document.createElement('span');
        digit.className = 'odometer-digit';
        const strip = document.createElement('span');
        strip.className = 'odometer-strip';
        strip.dataset.odometerStrip = '';
        strip.style.setProperty('--index', i++);
        for (let k = 0; k <= 9; k++) {
          const figure = document.createElement('span');
          figure.textContent = k;
          strip.append(figure);
        }
        digit.append(strip);
        return digit;
      }),
    );
    void odo.offsetWidth; // new strips start at 0, then roll
  };

  const set = (text) => {
    const next = text.replace(/\d/g, '0');
    if (next !== shape) {
      build(text);
      shape = next;
    }
    const strips = odo.querySelectorAll('[data-odometer-strip]');
    let j = 0;
    for (const ch of text) if (/\d/.test(ch)) strips[j++].style.setProperty('--digit', ch);
    if (!label) sr.textContent = text;
  };

  return { set, label: sr };
}
