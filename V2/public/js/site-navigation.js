/* ============================================
   SITE NAVIGATION (src/components/SiteNavigation.astro, src/styles/components/site-navigation.css)
   A drop leaves the current link's bar for the hovered or focused link,
   like a drop of water pulling away from the surface, and merges back.
   On a page holding the sections the links lead to (home), the current
   link follows the section in view (aria-current="location").
============================================ */

/* Drawn in an SVG over the nav (the bar itself stays in CSS, a[aria-current="page"]::after):
   - a swelling at the end of the bar (the water surface)
   - the drop
   - the neck joining them while they are close (metaball curve), which
     stretches, then snaps
   Each move is a list of tweens that always starts from the current state,
   so a new hover can interrupt the previous one at any time. */

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeIn = (k) => k ** 3;
const easeOut = (k) => 1 - (1 - k) ** 3;
const easeInOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

export function initSiteNavigation() {
  const nav = document.querySelector('[data-site-navigation]');
  if (!nav) return;
  // No current link while no section of the nav is in view: no bar then
  let active = nav.querySelector('a[aria-current]');

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  const neck = document.createElementNS(NS, 'path');
  const swell = document.createElementNS(NS, 'circle');
  const drop = document.createElementNS(NS, 'ellipse');
  svg.setAttribute('class', 'site-navigation-drop');
  svg.setAttribute('aria-hidden', 'true');
  neck.setAttribute('class', 'site-navigation-water');
  swell.setAttribute('class', 'site-navigation-water');
  drop.setAttribute('class', 'site-navigation-dot');
  svg.append(neck, swell, drop);
  nav.append(svg);

  /* Sizes come from site-navigation.css (--bar-height, --dot) */
  const css = getComputedStyle(nav);
  const BAR = parseFloat(css.getPropertyValue('--bar-height')) / 2; // bar half thickness
  const R = parseFloat(css.getPropertyValue('--dot')) / 2; // drop radius
  const SWELL = BAR * 2.4; // the surface rises as the drop pulls away
  const SNAP = SWELL + R * 2.5; // the neck breaks past this distance
  const GAP = SNAP + 1.5; // where the drop is free

  /* Geometry of the bar, read from the active link (null without one) */
  let g = null;
  const measure = () => {
    if (!active) {
      g = null;
      return;
    }
    const after = getComputedStyle(active, '::after');
    const left = active.offsetLeft + parseFloat(after.left);
    const right = active.offsetLeft + active.offsetWidth - parseFloat(after.right);
    const y = active.offsetTop + active.offsetHeight - parseFloat(after.bottom) - BAR;
    g = { y, left: left + BAR, right: right - BAR, center: (left + right) / 2 };
  };
  const centerOf = (link) => link.offsetLeft + link.offsetWidth / 2;
  // Height of the bar under any link, for the drop when no link is current
  const dropY = () => {
    const link = nav.querySelector('a');
    return link.offsetTop + link.offsetHeight - parseFloat(css.getPropertyValue('--bar-y')) - BAR;
  };
  const sideOf = (x) => (x >= g.center ? 1 : -1);
  const endOf = (side) => (side > 0 ? g.right : g.left);

  /* State: drop position and radius, swelling radius */
  const s = { x: 0, r: 0, r1: BAR, attached: true, stretch: 0 };

  const render = () => {
    if (!g) {
      // No bar: a lone drop, already in accent
      drop.setAttribute('cx', s.x);
      drop.setAttribute('cy', dropY());
      drop.setAttribute('rx', s.r);
      drop.setAttribute('ry', s.r);
      neck.setAttribute('d', '');
      swell.setAttribute('r', 0);
      svg.style.setProperty('--progress', 1);
      return;
    }
    const side = sideOf(s.x);
    const end = endOf(side);
    // Distance beyond the end of the bar (0 while over it)
    const out = Math.max(0, (s.x - end) * side);

    drop.setAttribute('cx', s.x);
    drop.setAttribute('cy', g.y);
    drop.setAttribute('rx', s.r * (1 + s.stretch));
    drop.setAttribute('ry', s.r * (1 - s.stretch * 0.4));

    const path = s.r > 0.3 ? metaball([end, g.y], Math.max(s.r1, BAR), [s.x, g.y], s.r) : '';
    neck.setAttribute('d', path);
    swell.setAttribute('cx', end);
    swell.setAttribute('cy', g.y);
    swell.setAttribute('r', path || s.r1 > BAR + 0.05 ? Math.max(s.r1, BAR) : 0);

    // Water colored while it touches the bar, accent once free
    svg.style.setProperty('--progress', clamp((out - SNAP + 1) / 6, 0, 1).toFixed(3));
  };

  /* ---------- Tweens ---------- */

  let queue = [];
  let seg = null;
  let raf = 0;
  let last = 0;

  const next = () => {
    seg = queue.shift() || null;
    if (!seg) {
      s.stretch = 0;
      render();
      return;
    }
    seg.onStart?.();
    seg.from = { ...s };
    seg.start = performance.now();
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const tick = (now) => {
    raf = 0;
    if (!seg) return;
    // The frame time can be slightly earlier than the segment start: clamp at 0
    const ms = Math.max(0, now - seg.start);
    const k = Math.min(1, ms / seg.dur);
    const px = s.x;
    seg.apply(k, seg.from, ms);
    // The drop stretches with its speed
    const dt = Math.max(1, now - last);
    last = now;
    const speed = Math.abs(s.x - px) / dt;
    s.stretch += (clamp(speed * 0.3, 0, 0.35) - s.stretch) * 0.4;
    render();
    if (k < 1) raf = requestAnimationFrame(tick);
    else {
      seg.onEnd?.();
      next();
    }
  };

  const run = (segments) => {
    queue = segments;
    last = performance.now();
    next();
  };

  // The drop forms at the end of the bar, stretches, snaps
  const detach = (side) => ({
    dur: 340,
    onStart: () => {
      if (s.r === 0) s.x = endOf(side) - side * BAR;
    },
    apply: (k, f) => {
      // Slow at first (the surface holds it), then it lets go
      s.x = lerp(f.x, endOf(side) + side * GAP, k * k);
      s.r = lerp(f.r, R, easeOut(Math.min(1, k / 0.5)));
      s.r1 = lerp(f.r1, SWELL, easeOut(Math.min(1, k / 0.7)));
    },
    onEnd: () => (s.attached = false),
  });

  // Free drop moving to x; the surface settles behind it
  const travel = (x, ease = easeOut) => ({
    dur: clamp(160 + Math.abs(x - s.x) * 1.4, 200, 420),
    apply: (k, f, ms) => {
      s.x = lerp(f.x, x, ease(k));
      s.r = lerp(f.r, R, k);
      s.r1 = lerp(f.r1, BAR, easeOut(Math.min(1, ms / 220)));
    },
  });

  // Within reach of the surface, the neck forms, the drop is pulled in,
  // keeps its size until it touches the bar, then is absorbed
  const merge = (side) => ({
    dur: 320,
    onStart: () => (s.attached = true),
    apply: (k, f) => {
      s.x = lerp(f.x, endOf(side) - side * BAR, easeInOut(k));
      s.r = k < 0.45 ? f.r : lerp(f.r, 0, easeIn((k - 0.45) / 0.55));
      s.r1 =
        k < 0.6
          ? lerp(f.r1, SWELL, easeOut(k / 0.6))
          : lerp(SWELL, BAR, easeOut((k - 0.6) / 0.4));
    },
  });

  /* ---------- Moves ---------- */

  const settle = (x, r, attached) => {
    queue = [];
    seg = null;
    Object.assign(s, { x, r, r1: BAR, attached, stretch: 0 });
    render();
  };

  const go = (link) => {
    if (link === active) return back();
    measure();
    const x = centerOf(link);
    if (!g) {
      // No bar to leave: the drop appears under the link, then travels
      if (s.r > 0 && !reduceMotion()) run([travel(x)]);
      else settle(x, R, false);
      return;
    }
    if (reduceMotion()) return settle(x, R, false);
    if (s.attached) run([detach(sideOf(x)), travel(x)]);
    else run([travel(x)]);
  };

  const back = () => {
    measure();
    if (!g) return settle(s.x, 0, true);
    if (reduceMotion()) return settle(g.center, 0, true);
    if (s.attached) {
      if (s.r > 0) run([merge(sideOf(s.x))]);
      return;
    }
    // Stop just inside reach, so the neck reaches out before the merge
    const side = sideOf(s.x);
    run([travel(endOf(side) + side * (BAR + R * 2.5 - 0.5), easeInOut), merge(side)]);
  };

  // At rest: the drop is absorbed into the bar of the current link
  const rest = () => {
    measure();
    settle(g ? g.center : 0, 0, true);
  };
  rest();

  nav.querySelectorAll('a').forEach((link) =>
    link.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && go(link)),
  );
  nav.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && back());

  nav.addEventListener('focusin', (e) => {
    if (e.target.matches('a:focus-visible')) go(e.target);
  });
  nav.addEventListener('focusout', (e) => {
    if (!nav.contains(e.relatedTarget)) back();
  });

  // Widths change with the language, the window and the font: re-measure at rest
  const resync = () => {
    if (!s.attached || seg) return;
    rest();
  };
  window.addEventListener('resize', resync);

  // The current link changes with the section in view; at rest the bar moves
  // at once, during a hover the drop merges into the new bar when it comes back
  const following = followSections(nav, (link) => {
    if (link === active) return;
    nav.querySelectorAll('a[aria-current]').forEach((a) => a.removeAttribute('aria-current'));
    if (link) link.setAttribute('aria-current', 'location');
    active = link;
    resync();
  });

  // Scrolling up: the bars move the other way (site-navigation.css)
  if (following) {
    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      if (window.scrollY !== lastY) nav.classList.toggle('is-backward', window.scrollY < lastY);
      lastY = window.scrollY;
    }, { passive: true });
  }
  document.fonts?.ready.then(resync);
  new MutationObserver(resync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}

/* ---------- Current section ----------
   Links that lead to a section of this page (/#work on the home page):
   the current one is the section crossing a line at 40% of the viewport. */
function followSections(nav, setActive) {
  const targets = new Map();
  nav.querySelectorAll('a[href*="#"]').forEach((link) => {
    const url = new URL(link.href);
    const section = url.pathname === location.pathname && document.getElementById(url.hash.slice(1));
    if (section) targets.set(section, link);
  });
  if (!targets.size || !('IntersectionObserver' in window)) return false;

  const inView = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
      // The last one in document order if two touch the line
      const section = [...targets.keys()].filter((t) => inView.has(t)).pop();
      setActive(section ? targets.get(section) : null);
    },
    { rootMargin: '-40% 0px -59% 0px' },
  );
  targets.forEach((_, section) => io.observe(section));
  return true;
}

/* Metaball bridge between two circles (c1, r1) and (c2, r2): the two curved
   sides of the neck. Empty once they are too far apart (the neck breaks). */
function metaball(c1, r1, c2, r2, v = 0.5, handle = 2.4) {
  const d = Math.hypot(c2[0] - c1[0], c2[1] - c1[1]);
  if (!r1 || !r2 || d > r1 + r2 * 2.5 || d <= Math.abs(r1 - r2)) return '';

  let u1 = 0;
  let u2 = 0;
  if (d < r1 + r2) {
    u1 = Math.acos((r1 * r1 + d * d - r2 * r2) / (2 * r1 * d));
    u2 = Math.acos((r2 * r2 + d * d - r1 * r1) / (2 * r2 * d));
  }
  const a = Math.atan2(c2[1] - c1[1], c2[0] - c1[0]);
  const spread = Math.acos((r1 - r2) / d);
  const a1 = a + u1 + (spread - u1) * v;
  const a2 = a - u1 - (spread - u1) * v;
  const a3 = a + Math.PI - u2 - (Math.PI - u2 - spread) * v;
  const a4 = a - Math.PI + u2 + (Math.PI - u2 - spread) * v;

  const at = (c, angle, r) => [c[0] + r * Math.cos(angle), c[1] + r * Math.sin(angle)];
  const p1 = at(c1, a1, r1);
  const p2 = at(c1, a2, r1);
  const p3 = at(c2, a3, r2);
  const p4 = at(c2, a4, r2);

  const total = r1 + r2;
  const h = Math.min(v * handle, Math.hypot(p1[0] - p3[0], p1[1] - p3[1]) / total) *
    Math.min(1, (d * 2) / total);
  const h1 = at(p1, a1 - Math.PI / 2, r1 * h);
  const h2 = at(p2, a2 + Math.PI / 2, r1 * h);
  const h3 = at(p3, a3 + Math.PI / 2, r2 * h);
  const h4 = at(p4, a4 - Math.PI / 2, r2 * h);

  const f = (p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
  return `M${f(p1)}C${f(h1)} ${f(h3)} ${f(p3)}L${f(p4)}C${f(h4)} ${f(h2)} ${f(p2)}Z`;
}
