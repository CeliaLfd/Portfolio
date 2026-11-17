/* ============================================
   INSPECT MODE (footer toggle, src/styles/inspect.css)
   Shows what the page is built with, like Figma's Dev Mode on the site itself:
   - the page container and its gutters;
   - the column tracks of the CSS grid under the pointer;
   - on hover: the same selection frame as the logo, the padding, and a tag
     with the component (data-component on each Astro component), the size,
     and the design tokens behind the styles.
   Tokens are read from the :root custom properties of the stylesheets, then
   matched against the computed styles: nothing is written by hand.
   Mouse only. Links keep working. Esc or the toggle to leave.
   The mode stays on from page to page (sessionStorage).
============================================ */

const KEY = 'portfolio-inspect';

export function initInspect() {
  const toggle = document.querySelector('[data-inspect-toggle]');
  if (!toggle || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  toggle.hidden = false;

  let layer = null;
  let tokens = null;
  let target = null;
  let raf = 0;

  /* ---------- Overlay ---------- */

  const el = (cls, parent, tag = 'div') => {
    const node = document.createElement(tag);
    node.className = cls;
    parent.append(node);
    return node;
  };

  const buildLayer = () => {
    const root = document.createElement('div');
    root.className = 'inspect-layer';
    root.setAttribute('aria-hidden', 'true');
    const parts = {
      root,
      gutters: [el('inspect-gutter', root), el('inspect-gutter', root)],
      tracks: el('inspect-tracks', root),
      pad: el('inspect-pad', root),
      frame: el('inspect-frame', root),
      tip: el('inspect-tip', root),
    };
    for (let i = 0; i < 4; i++) el('', parts.frame, 'i');
    document.body.append(root);
    return parts;
  };

  /* ---------- On / off ---------- */

  const setOn = (on) => {
    toggle.setAttribute('aria-pressed', String(on));
    document.documentElement.classList.toggle('is-inspecting', on);
    try {
      on ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY);
    } catch {}
    if (on) {
      tokens ??= readTokens();
      layer ??= buildLayer();
      document.addEventListener('pointermove', onMove);
      window.addEventListener('scroll', redraw, { passive: true });
      window.addEventListener('resize', redraw);
      drawGutters();
    } else {
      document.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', redraw);
      window.removeEventListener('resize', redraw);
      layer?.root.remove();
      layer = null;
      target = null;
    }
  };

  toggle.addEventListener('click', () => setOn(toggle.getAttribute('aria-pressed') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && layer) setOn(false);
  });
  try {
    if (sessionStorage.getItem(KEY)) setOn(true);
  } catch {}

  /* ---------- Hover ---------- */

  function onMove(e) {
    if (e.pointerType !== 'mouse') return;
    const next = pick(e.target);
    if (next === target) return;
    target = next;
    redraw();
  }

  function redraw() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!layer) return;
      drawGutters();
      draw(target);
    });
  }

  // The element worth describing: skip language wrappers and SVG internals
  function pick(node) {
    let n = node;
    while (n && n !== document.body) {
      if (n.closest?.('.inspect-layer')) return null;
      if (n instanceof SVGElement && n.ownerSVGElement) n = n.ownerSVGElement;
      else if (n.matches('span.en, span.fr') && n.parentElement) n = n.parentElement;
      else return n;
    }
    return null;
  }

  /* ---------- Drawing ---------- */

  const box = (node, r) => {
    node.style.left = `${r.left}px`;
    node.style.top = `${r.top}px`;
    node.style.width = `${r.width}px`;
    node.style.height = `${r.height}px`;
  };

  // Page container: its gutters (side padding) tinted
  function drawGutters() {
    const container = (target?.closest('.container, [class^="container-"]')) ||
      document.querySelector('main');
    const [left, right] = layer.gutters;
    if (!container) return;
    const r = container.getBoundingClientRect();
    const cs = getComputedStyle(container);
    const pl = parseFloat(cs.paddingLeft);
    const pr = parseFloat(cs.paddingRight);
    box(left, { left: r.left, top: 0, width: pl, height: innerHeight });
    box(right, { left: r.right - pr, top: 0, width: pr, height: innerHeight });
  }

  function draw(node) {
    const { frame, pad, tip, tracks } = layer;
    const show = Boolean(node);
    frame.hidden = pad.hidden = tip.hidden = tracks.hidden = !show;
    if (!show) return;

    const r = node.getBoundingClientRect();
    const cs = getComputedStyle(node);
    box(frame, r);

    // Padding as a tinted inner border
    box(pad, r);
    pad.style.borderWidth = ['Top', 'Right', 'Bottom', 'Left']
      .map((s) => `${parseFloat(cs[`padding${s}`])}px`)
      .join(' ');

    drawTracks(node);

    tip.innerHTML = describe(node, r, cs);
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let x = Math.min(Math.max(8, r.left), innerWidth - tw - 8);
    let y = r.bottom + 10;
    if (y + th > innerHeight - 8) y = Math.max(8, r.top - th - 10);
    tip.style.transform = `translate(${x}px, ${y}px)`;
  }

  // Columns of the nearest CSS grid (the element itself or a parent)
  function drawTracks(node) {
    const { tracks } = layer;
    let grid = node;
    while (grid && grid !== document.body && getComputedStyle(grid).display !== 'grid') {
      grid = grid.parentElement;
    }
    const cs = grid && grid !== document.body ? getComputedStyle(grid) : null;
    const cols = cs ? cs.gridTemplateColumns.split(' ').map(parseFloat).filter((n) => n > 0) : [];
    if (cols.length < 2) {
      tracks.replaceChildren();
      return;
    }
    const r = grid.getBoundingClientRect();
    const gap = parseFloat(cs.columnGap) || 0;
    let x = r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
    tracks.replaceChildren(
      ...cols.map((w) => {
        const col = document.createElement('div');
        col.className = 'inspect-track';
        box(col, { left: x, top: r.top, width: w, height: r.height });
        x += w + gap;
        return col;
      }),
    );
  }

  /* ---------- Tag content ---------- */

  function describe(node, r, cs) {
    const lines = [];
    const row = (label, value) =>
      lines.push(`<span class="inspect-k">${label}</span>${value}`);

    if (hasText(node)) {
      row('font', `${fontToken(cs.fontFamily)} · ${lengthToken(cs.fontSize, 'fs')}`);
      row('color', colorToken(cs.color));
    }
    if (!isClear(cs.backgroundColor)) row('bg', colorToken(cs.backgroundColor));

    const pads = ['Top', 'Right', 'Bottom', 'Left'].map((s) => cs[`padding${s}`]);
    if (pads.some((p) => parseFloat(p))) row('padding', shorthand(pads.map((p) => lengthToken(p, 's'))));

    if (/flex|grid/.test(cs.display)) {
      const gap = cs.columnGap !== 'normal' && parseFloat(cs.columnGap) ? cs.columnGap : cs.rowGap;
      if (gap !== 'normal' && parseFloat(gap)) row('gap', lengthToken(gap, 's'));
    }
    const radius = cs.borderTopLeftRadius;
    if (parseFloat(radius)) row('radius', lengthToken(radius, 'radius'));

    return (
      `<div class="inspect-name">${name(node)}</div>` +
      `<div class="inspect-size">${Math.round(r.width)} × ${Math.round(r.height)}</div>` +
      lines.map((l) => `<div>${l}</div>`).join('')
    );
  }

  // <Component> for a component root, <Component> › tag.class inside one
  function name(node) {
    const own = node.dataset?.component;
    if (own) return `&lt;${own}&gt;`;
    const tag = node.tagName.toLowerCase();
    const cls = typeof node.className === 'string' ? node.className.trim().split(/\s+/)[0] : '';
    const self = cls ? `${tag}.${cls}` : tag;
    const parent = node.parentElement?.closest('[data-component]');
    return parent ? `&lt;${parent.dataset.component}&gt; › ${self}` : self;
  }

  // Text set directly, through a language wrapper, or a text element
  const hasText = (node) =>
    [...node.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ||
    [...node.children].some((c) => c.matches('span.en, span.fr')) ||
    node.matches('p, h1, h2, h3, h4, h5, h6, a, button, li, label, blockquote, figcaption');

  const isClear = (c) => c === 'transparent' || /rgba?\(.*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);

  const shorthand = ([t, r, b, l]) => {
    if (t === r && t === b && t === l) return t;
    if (t === b && r === l) return `${t} ${r}`;
    return `${t} ${r} ${b} ${l}`;
  };

  const tok = (n) => `<span class="inspect-token">${n}</span>`;

  function lengthToken(value, kind) {
    const px = Math.round(parseFloat(value) * 100) / 100;
    const hit = tokens[kind].get(px);
    return hit ? tok(hit) : `${px}px`;
  }

  function colorToken(value) {
    const swatch = `<span class="inspect-swatch" style="background:${value}"></span>`;
    const hit = tokens.color.get(value);
    return swatch + (hit ? tok(hit) : value);
  }

  function fontToken(family) {
    const hit = tokens.font.get(firstFamily(family));
    return hit ? tok(hit) : firstFamily(family);
  }
}

/* ---------- Tokens: :root custom properties → reverse maps ---------- */

const firstFamily = (f) => f.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();

function readTokens() {
  const names = [];
  const walk = (rules) => {
    for (const rule of rules) {
      if (rule.selectorText?.split(',').some((s) => s.trim() === ':root')) {
        for (const prop of rule.style) if (prop.startsWith('--') && !names.includes(prop)) names.push(prop);
      }
      if (rule.cssRules) walk(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules);
    } catch {} // cross-origin sheets (Google Fonts)
  }

  const root = getComputedStyle(document.documentElement);
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  document.body.append(probe);

  const maps = { s: new Map(), fs: new Map(), radius: new Map(), color: new Map(), font: new Map() };
  // First name wins: aliases declared later (--black: var(--ink)) don't replace it
  const add = (map, key, n) => !map.has(key) && map.set(key, n);

  for (const n of names) {
    const raw = root.getPropertyValue(n).trim();
    if (!raw) continue;
    const kind = /^--s\d+$/.test(n) ? 's' : /^--fs-/.test(n) ? 'fs' : /^--radius/.test(n) ? 'radius' : null;
    if (kind && CSS.supports('width', raw) && !raw.includes('%')) {
      probe.style.width = raw;
      add(maps[kind], Math.round(parseFloat(getComputedStyle(probe).width) * 100) / 100, n);
    } else if (CSS.supports('color', raw)) {
      probe.style.color = raw;
      add(maps.color, getComputedStyle(probe).color, n);
    } else if (/^--(display|sans|serif|mono)$/.test(n)) {
      add(maps.font, firstFamily(raw), n);
    }
  }
  probe.remove();
  return maps;
}
