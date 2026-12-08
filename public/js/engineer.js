/* ============================================
   ENGINEER VIEW (ViewSwitch.astro, Engineer.astro, src/styles/components/engineer.css)
   The visitor reads the site as a designer or as an engineer.
   - Switch: buttons, E to toggle, Esc to leave; kept for the visit
     (sessionStorage, applied before the first paint by Layout.astro)
   - Always on: the grid (CSS), the names of the main components, the
     distances between the blocks of each section with their token
   - Hover (mouse only): the V1 Inspect frame and its tag
   Values are read from the page and the stylesheets, never written by hand.
============================================ */

const KEY = 'portfolio-reading';
// Small pieces named on hover only: the view stays light
const ATOMS = ['Button', 'SectionHeader', 'Highlight', 'Camera', 'Icon'];

const root = document.documentElement;
const isEngineer = () => root.dataset.reading === 'engineer';
const fr = () => document.documentElement.lang === 'fr';

let tokens = null;
let rules = null;

export function initEngineer() {
  const buttons = [...document.querySelectorAll('[data-reading-value]')];
  const layer = document.querySelector('[data-engineer-layer]');
  if (!buttons.length || !layer) return;
  const announce = document.querySelector('[data-reading-announce]');

  nameComponents();

  const measure = () => {
    layer.replaceChildren();
    if (!isEngineer()) return;
    tokens ??= readTokens();
    layer.style.height = `${root.scrollHeight}px`;
    drawDistances(layer);
  };

  const setView = (view, { quiet = false } = {}) => {
    root.dataset.reading = view;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.readingValue === view)));
    try {
      view === 'engineer' ? sessionStorage.setItem(KEY, view) : sessionStorage.removeItem(KEY);
    } catch {}
    measure();
    if (view !== 'engineer') hideInspector();
    if (!quiet && announce) {
      announce.textContent = view === 'engineer'
        ? (fr() ? 'Vue Engineer : grille, composants et espacements affichés.' : 'Engineer view: grid, components and spacing shown.')
        : (fr() ? 'Vue Designer.' : 'Designer view.');
    }
  };

  buttons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.readingValue)));

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, [contenteditable]')) return;
    if (e.key === 'e' || e.key === 'E') setView(isEngineer() ? 'designer' : 'engineer');
    if (e.key === 'Escape' && isEngineer()) setView('designer');
  });

  // The layout moves: fonts, images, resizes, the other language
  let frame = 0;
  const remeasure = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  new ResizeObserver(remeasure).observe(document.body);
  document.fonts?.ready.then(remeasure);
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', remeasure));

  initInspector();
  // The inline script of Layout.astro may already have set the view
  setView(isEngineer() ? 'engineer' : 'designer', { quiet: true });
}

/* ---------- Names of the main components ---------- */

// Outermost components only, not the atoms nor what is hidden
function nameComponents() {
  document.querySelectorAll('[data-component]').forEach((el) => {
    const name = el.dataset.component;
    if (ATOMS.includes(name) || el instanceof SVGElement || el.matches('dialog, [inert]')) return;
    if (el.parentElement.closest('[data-component]')) return;
    el.dataset.engineerNamed = '';
    const tag = document.createElement('span');
    tag.className = 'engineer-name';
    tag.dataset.engineerName = '';
    tag.setAttribute('aria-hidden', 'true');
    tag.textContent = `<${name} />`;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.prepend(tag);
  });
}

/* ---------- Distances between the blocks of each section ---------- */

function drawDistances(layer) {
  const visible = (el) => el.offsetParent !== null && !el.hasAttribute('data-engineer-name');
  document.querySelectorAll('main section .container').forEach((container) => {
    const blocks = [...container.children].filter(visible);
    for (let i = 1; i < blocks.length; i++) {
      const a = blocks[i - 1].getBoundingClientRect();
      const b = blocks[i].getBoundingClientRect();
      const gap = Math.round((b.top - a.bottom) * 100) / 100;
      if (gap < 8) continue;
      const line = document.createElement('div');
      line.className = 'engineer-redline';
      line.style.top = `${a.bottom + scrollY}px`;
      line.style.left = `${b.left + scrollX - 14}px`;
      line.style.height = `${gap}px`;
      const token = tokens.space.get(gap);
      line.innerHTML = `<span>${token ? `${token} ${gap}` : `${gap}px`}</span>`;
      layer.append(line);
    }
  });
}

/* ---------- Tokens ---------- */

const firstFamily = (f) => f.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
const round = (n) => Math.round(n * 100) / 100;

// :root custom properties → reverse maps (first name wins over aliases)
function readTokens() {
  const names = new Set();
  const walk = (list) => {
    for (const rule of list) {
      if (rule.selectorText?.split(',').some((s) => s.trim() === ':root')) {
        for (const prop of rule.style) if (prop.startsWith('--') && !prop.startsWith('--engineer')) names.add(prop);
      }
      if (rule.cssRules) walk(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules); } catch {} // cross-origin sheets (Google Fonts)
  }
  const css = getComputedStyle(root);
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const maps = { space: new Map(), size: new Map(), radius: new Map(), color: new Map(), font: new Map() };
  const add = (map, key, n) => !map.has(key) && map.set(key, n);
  const px = (raw) => { probe.style.width = raw; return round(parseFloat(getComputedStyle(probe).width)); };
  for (const n of names) {
    const raw = css.getPropertyValue(n).trim();
    if (!raw) continue;
    if (/^--space-\d+$/.test(n)) add(maps.space, px(raw), n);
    else if (/^--font-size-/.test(n)) add(maps.size, px(raw), n);
    else if (/^--radius/.test(n)) add(maps.radius, px(raw), n);
    else if (/^--(serif|sans|mono|hand|display)$/.test(n)) add(maps.font, firstFamily(raw), n);
    else if (CSS.supports('color', raw)) {
      probe.style.color = raw;
      add(maps.color, getComputedStyle(probe).color, n);
    }
  }
  probe.remove();
  return maps;
}

// The token a rule declares for a property (var(--x) at the start of the
// value): two tokens can share a value (--ink and --black), the CSS knows
// which one is used. Later rules win; specificity is left aside.
function collectRules() {
  const list = [];
  const walk = (group, media) => {
    for (const rule of group) {
      if (rule.selectorText) list.push({ selector: rule.selectorText, style: rule.style, media });
      else if (rule.cssRules) walk(rule.cssRules, rule.media?.mediaText || rule.conditionText || media);
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules, null); } catch {}
  }
  return list;
}

function declared(el, props, inherit = false) {
  rules ??= collectRules();
  const pick = (style) => {
    let name = null;
    for (const prop of props) {
      const m = style.getPropertyValue(prop).trim().match(/^var\((--[\w-]+)\)/);
      if (m) name = m[1];
    }
    return name;
  };
  for (let node = el; node?.nodeType === 1; node = inherit ? node.parentElement : null) {
    let name = null;
    for (const r of rules) {
      if (r.media && !matchMedia(r.media).matches) continue;
      let hit = false;
      try { hit = node.matches(r.selector); } catch {}
      if (hit) name = pick(r.style) ?? name;
    }
    name = pick(node.style) ?? name;
    if (name) return name;
  }
  return null;
}

// Value of a custom property in px, as resolved on an element
function tokenPx(el, name) {
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  if (!raw) return NaN;
  const probe = document.createElement('div');
  probe.style.cssText = `position:absolute;visibility:hidden;width:${raw}`;
  el.append(probe);
  const v = round(parseFloat(getComputedStyle(probe).width));
  probe.remove();
  return v;
}

const token = (name) => `<span class="engineer-token">${name}</span>`;

function lengthToken(value, kind, el, props) {
  const v = round(parseFloat(value));
  let name = declared(el, props);
  // A shorthand can hold several tokens: keep the declared one only if it matches
  if (name && tokenPx(el, name) !== v) name = null;
  name ||= tokens[kind].get(v);
  return name ? `${token(name)} ${v}` : `${v}px`;
}

function colorToken(value, el, props, inherit) {
  const name = declared(el, props, inherit) || tokens.color.get(value);
  return `<span class="engineer-swatch" style="background:${value}"></span>${name ? token(name) : value}`;
}

/* ---------- Hover inspector ---------- */

let inspector, tracks, padBox, frameBox, tip;
let target = null;

function hideInspector() {
  if (inspector) inspector.hidden = true;
  target = null;
}

const place = (node, r) => Object.assign(node.style, {
  left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
});

function initInspector() {
  inspector = document.querySelector('[data-engineer-inspector]');
  if (!inspector || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  [tracks, padBox, frameBox, tip] = inspector.children;

  document.addEventListener('pointermove', (e) => {
    if (!isEngineer() || e.pointerType !== 'mouse') return;
    const node = pick(e.target);
    if (!node) return hideInspector();
    if (node === target) return;
    target = node;
    inspect(node);
    // Again once a hover transition has settled
    setTimeout(() => target === node && isEngineer() && inspect(node), 220);
  });
  root.addEventListener('pointerleave', hideInspector);
  addEventListener('scroll', () => target && isEngineer() && inspect(target), { passive: true });
}

// The element worth describing: skip language wrappers and SVG internals
function pick(node) {
  let n = node;
  while (n && n !== document.body) {
    if (n.closest?.('[data-engineer-inspector], [data-engineer-grid], [data-engineer-layer]')) return null;
    if (n instanceof SVGElement && n.ownerSVGElement) n = n.ownerSVGElement;
    else if (n.matches('span.en, span.fr, [data-engineer-name]') && n.parentElement) n = n.parentElement;
    else return n;
  }
  return null;
}

function inspect(node) {
  tokens ??= readTokens();
  const r = node.getBoundingClientRect();
  const cs = getComputedStyle(node);
  const rows = [];
  const row = (k, v) => rows.push(`<div><span class="engineer-key">${k}</span>${v}</div>`);

  const hasText = [...node.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    || [...node.children].some((c) => c.matches('span.en, span.fr'));
  if (hasText) {
    const family = tokens.font.get(firstFamily(cs.fontFamily));
    row('font', `${family ? token(family) : firstFamily(cs.fontFamily)} ${lengthToken(cs.fontSize, 'size', node, ['font-size'])}`);
    row('color', colorToken(cs.color, node, ['color'], true));
  }
  const bg = cs.backgroundColor;
  if (bg !== 'transparent' && !/,\s*0\)$/.test(bg)) row('bg', colorToken(bg, node, ['background-color', 'background']));

  const pads = ['Top', 'Right', 'Bottom', 'Left'].map((s) => round(parseFloat(cs[`padding${s}`])));
  if (pads.some(Boolean)) {
    const [t, rt, b, l] = pads.map((v) => (v ? (tokens.space.has(v) ? token(tokens.space.get(v)) : `${v}px`) : '0'));
    row('padding', t === b && rt === l ? (t === rt ? t : `${t} ${rt}`) : `${t} ${rt} ${b} ${l}`);
  }
  if (/flex|grid/.test(cs.display)) {
    const gap = parseFloat(cs.columnGap) ? cs.columnGap : cs.rowGap;
    if (parseFloat(gap)) row('gap', lengthToken(gap, 'space', node, ['column-gap', 'gap']));
  }
  if (parseFloat(cs.borderTopLeftRadius)) {
    row('radius', lengthToken(cs.borderTopLeftRadius, 'radius', node, ['border-top-left-radius', 'border-radius']));
  }

  place(frameBox, r);
  place(padBox, r);
  padBox.style.borderWidth = pads.map((v) => `${v}px`).join(' ');
  drawTracks(node);

  tip.innerHTML = `<div>${nameOf(node)}</div><div class="engineer-size">${round(r.width)} × ${round(r.height)}</div>${rows.join('')}`;
  inspector.hidden = false;
  const x = Math.min(Math.max(8, r.left), innerWidth - tip.offsetWidth - 8);
  let y = r.bottom + 10;
  if (y + tip.offsetHeight > innerHeight - 8) y = Math.max(8, r.top - tip.offsetHeight - 10);
  tip.style.transform = `translate(${x}px, ${y}px)`;
}

// <Component /> for a component root, <Component /> › tag.class inside one
function nameOf(node) {
  if (node.dataset?.component) return `&lt;${node.dataset.component} /&gt;`;
  const tag = node.tagName.toLowerCase();
  const cls = typeof node.className === 'string' ? node.className.trim().split(/\s+/)[0] : '';
  const self = cls ? `${tag}.${cls}` : tag;
  const parent = node.parentElement?.closest('[data-component]');
  return parent ? `&lt;${parent.dataset.component} /&gt; › ${self}` : self;
}

// Columns of the nearest CSS grid (the element itself or a parent)
function drawTracks(node) {
  let grid = node;
  while (grid && grid !== document.body && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement;
  const cs = grid && grid !== document.body ? getComputedStyle(grid) : null;
  const cols = cs ? cs.gridTemplateColumns.split(' ').map(parseFloat).filter((n) => n > 0) : [];
  if (cols.length < 2) return tracks.replaceChildren();
  const r = grid.getBoundingClientRect();
  const gap = parseFloat(cs.columnGap) || 0;
  let x = r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
  tracks.replaceChildren(...cols.map((w) => {
    const col = document.createElement('div');
    col.className = 'engineer-track';
    place(col, { left: x, top: r.top, width: w, height: r.height });
    x += w + gap;
    return col;
  }));
}
