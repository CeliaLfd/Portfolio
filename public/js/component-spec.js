/* ============================================
   COMPONENT SPEC (src/components/ComponentSpec.astro, src/styles/components/component-spec.css)
   - Callout lines: from each token chip to the point it styles, measured
     on screen, redrawn when the layout changes
   - The spacing chip also gets its measure: a bracket across the panel's
     padding, as wide as its token
   - Token values (300ms) and swatch colors are read from the component's CSS
============================================ */

// What each chip points at, in the frozen copies
const TARGETS = {
  bar: '[data-component-spec-area="bar"] [data-photo-actions-surface]',
  panel: '[data-component-spec-area="panel"] [data-photo-actions-surface]',
  label: '[data-component-spec-area="bar"] [data-component-spec-point="label"]',
  check: '[data-component-spec-area="panel"] [data-component-spec-point="check"]',
  muted: '[data-component-spec-area="panel"] [data-component-spec-point="muted"]',
  motion: '[data-component-spec-area="motion"]',
};

const ARROW =
  '<defs><marker id="spec-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" /></marker></defs>';

// "12" is pixels from the start, "50%" a share of the size
const offset = (value, size) => (value.endsWith('%') ? (size * parseFloat(value)) / 100 : parseFloat(value));

export function initComponentSpec() {
  document.querySelectorAll('[data-component-spec]').forEach((spec) => {
    const svg = spec.querySelector('[data-component-spec-lines]');
    const chips = [...spec.querySelectorAll('[data-component-spec-tag]')];
    // Token values live on the frozen copies of the component
    const styles = getComputedStyle(spec.querySelector('[data-component="PhotoActions"]') ?? spec);

    spec.querySelectorAll('[data-component-spec-value]').forEach((el) => {
      el.textContent = styles.getPropertyValue(el.dataset.componentSpecValue).trim();
    });
    spec.querySelectorAll('[data-component-spec-swatch]').forEach((el) => {
      el.style.setProperty('--swatch', styles.getPropertyValue(el.dataset.componentSpecSwatch).trim());
    });

    function draw() {
      if (getComputedStyle(svg).display === 'none') return;
      const box = spec.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      let out = ARROW;

      chips.forEach((chip) => {
        const target = spec.querySelector(TARGETS[chip.dataset.componentSpecTarget]);
        if (!target) return;
        const t = target.getBoundingClientRect();
        const c = chip.getBoundingClientRect();
        const [ax, ay] = chip.dataset.componentSpecAt.split(' ');
        const x1 = c.right - box.left + 4;
        const y1 = c.top - box.top + c.height / 2;
        const x2 = t.left - box.left + offset(ax, t.width);
        const y2 = t.top - box.top + offset(ay, t.height);
        out += `<circle class="is-dot" cx="${x1}" cy="${y1}" r="2" /><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#spec-arrow)" />`;

        if (chip.dataset.componentSpecGap) {
          const pad = parseFloat(styles.getPropertyValue(chip.dataset.componentSpecGap));
          const x = t.left - box.left;
          out += `<path class="is-gap" d="M${x} ${y2 - 4} V${y2 + 4} M${x} ${y2} H${x + pad} M${x + pad} ${y2 - 4} V${y2 + 4}" />`;
        }
      });

      svg.innerHTML = out;
    }

    draw();
    document.fonts?.ready.then(draw);
    new ResizeObserver(draw).observe(spec);
  });
}
