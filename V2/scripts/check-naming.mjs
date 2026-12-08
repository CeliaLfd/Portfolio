// Checks the CSS naming rules of V2 (CLAUDE.md, "CSS naming").
// The closed lists live in naming.json. Runs before every build (npm "prebuild").
// Usage: node scripts/check-naming.mjs [--all] [--strict]
//   --all     list every issue (default: 5 examples per rule)
//   --strict  fail on any issue (also when naming.json has "mode": "strict")

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(root, 'naming.json'), 'utf8'));
const strict = config.mode === 'strict' || process.argv.includes('--strict');
const showAll = process.argv.includes('--all');

const walk = (dir, ext) =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path, ext) : path.endsWith(ext) ? [path] : [];
      })
    : [];
const rel = (path) => relative(root, path);
const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const isProtected = (name) => (config.protected ?? []).some((p) => name === p || name.startsWith(p + '-'));

// ---------- Report

const issues = new Map(); // rule -> Set of lines

function report(rule, where, message) {
  if (!issues.has(rule)) issues.set(rule, new Set());
  issues.get(rule).add(`${where}  ${message}`);
}

// ---------- Words: abbreviations, lexicon, preferred element words

// Forbidden word -> Set of preferred terms. The lexicon applies to every name;
// element words only to classes (in a token, "top" is the CSS property)
const lexiconWords = new Map();
const elementWords = new Map();
const suggest = (map, word, term) => {
  if (!map.has(word)) map.set(word, new Set());
  map.get(word).add(term);
};
for (const [term, words] of Object.entries(config.lexicon)) words.forEach((w) => suggest(lexiconWords, w, term));
for (const [term, words] of Object.entries(config.elements)) words.forEach((w) => suggest(elementWords, w, term));

function checkName(name, where, kind) {
  if (/__|--|_|[A-Z]/.test(kind === 'token' ? name.replace(/^--/, '') : name)) {
    report('syntax', where, `${name}: lowercase words joined by single hyphens only`);
  }
  // Names validated as they are (naming.json "keptNames") are not split into words
  const words = config.keptNames.reduce((n, kept) => n.split(kept).join(''), name.replace(/^--/, ''));
  for (const word of words.split('-').filter(Boolean)) {
    if (config.abbreviations[word]) {
      report('abbreviation', where, `${name}: "${word}" → ${config.abbreviations[word]}`);
    } else if (/^[a-z]{1,2}\d+$/.test(word)) {
      report('abbreviation', where, `${name}: "${word}" is an abbreviation`);
    } else {
      const preferred = lexiconWords.get(word) ?? (kind === 'class' ? elementWords.get(word) : undefined);
      if (preferred) report('vocabulary', where, `${name}: "${word}" → ${[...preferred].join(' or ')}`);
    }
  }
}

const isState = (cls) => config.statePrefixes.some((p) => cls.startsWith(p));

// ---------- Components registry

const astroComponents = readdirSync(join(root, 'src/components'))
  .filter((f) => f.endsWith('.astro'))
  .map((f) => kebab(basename(f, '.astro')));

const stylesDir = join(root, 'src/styles');
const layerFiles = {
  'tokens.css': 'base',
  'base.css': 'base',
  'composition.css': 'composition',
  'utilities.css': 'utilities',
  'text.css': 'text',
  'style.css': 'index',
};
const layerOf = (path) => {
  const r = relative(stylesDir, path);
  if (layerFiles[r]) return layerFiles[r];
  if (r.startsWith('components/')) return 'component';
  if (r.startsWith('pages/')) return 'page';
  return 'unsorted';
};

const styleFiles = walk(stylesDir, '.css');
const componentNames = new Set([
  ...astroComponents,
  ...styleFiles.filter((f) => ['component', 'page'].includes(layerOf(f))).map((f) => basename(f, '.css')),
]);

for (const a of componentNames) {
  for (const b of componentNames) {
    if (b.startsWith(a + '-')) report('prefix conflict', b, `starts with the component name "${a}-"`);
  }
}

// ---------- CSS

const TYPOGRAPHY = /(?:^|[;{\s])(font-family|font-size|font-weight|line-height|letter-spacing|text-transform)\s*:/;
const definedClasses = new Set();

function rulesOf(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""');
  const rules = [];
  for (const m of clean.matchAll(/([^{}]+)\{/g)) {
    const selector = m[1].split(';').pop().trim();
    if (selector.startsWith('@') || !selector) continue;
    // Body: up to the next brace (rules are not nested in V2)
    const start = m.index + m[0].length;
    const end = clean.slice(start).search(/[{}]/);
    const body = clean.slice(start, end === -1 ? undefined : start + end);
    // View transition classes (::view-transition-group(*.name)) are not CSS classes
    const classes = [...selector.replace(/\[[^\]]*\]/g, '').replace(/::view-transition-[a-z-]+\([^)]*\)/g, '').matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((c) => c[1]);
    rules.push({ classes, body });
  }
  return rules;
}

for (const file of styleFiles) {
  const name = basename(file, '.css');
  const where = rel(file);
  const layer = layerOf(file);
  const css = readFileSync(file, 'utf8');
  const rules = rulesOf(css);
  rules.forEach((r) => r.classes.forEach((c) => definedClasses.add(c)));
  if (isProtected(name) || layer === 'index') continue;

  if (layer === 'unsorted') report('unsorted file', where, 'move it to a layer file or to components/ or pages/');

  for (const [, token] of css.matchAll(/(--[a-zA-Z][\w-]*)\s*:/g)) checkName(token, where, 'token');

  // Line height: the token of the font size (tokens.css), or 1 and below for a single-line figure or glyph
  if (basename(file) !== 'tokens.css') {
    for (const [, value] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/line-height:\s*([^;}]+)/g)) {
      const v = value.trim();
      if (!/^var\(--line-height-(\d+|fluid)\)$/.test(v) && !(/^[\d.]+$/.test(v) && Number(v) <= 1)) {
        report('line height', where, `line-height: ${v}: use the --line-height-* token of the font size`);
      }
    }
  }

  const seen = new Set();
  for (const { classes, body } of rules) {
    for (const cls of classes) {
      if (seen.has(cls)) continue;
      seen.add(cls);
      checkName(cls, where, 'class');
      if (isState(cls) || config.base.includes(cls)) continue;

      const lists = { base: config.base, composition: config.composition, utilities: config.utilities, text: config.textRoles };
      if (lists[layer] && !lists[layer].includes(cls)) {
        report('closed list', where, `.${cls} is not in the "${layer}" list of naming.json`);
      }
      if (layer === 'component' || layer === 'page') {
        if (cls !== name && !cls.startsWith(name + '-')) {
          report('foreign class', where, `.${cls} does not belong to "${name}": a component styles only its own classes`);
        } else if (cls !== name) {
          const rest = cls.slice(name.length + 1);
          if (rest.includes('-')) report('element', where, `.${cls}: an element is one word (here "${rest}")`);
        }
      }
    }
    const ownTypography = [name, ...classes].some((n) => config.ownTypography.includes(n));
    if ((layer === 'component' || layer === 'page') && !ownTypography && TYPOGRAPHY.test(body)) {
      report('typography', where, `${classes.map((c) => '.' + c).join(' ') || 'rule'} declares typography: use a text role in the markup`);
    }
  }

  if (layer === 'component' && !astroComponents.includes(name) && !(config.cssComponents ?? []).includes(name)) {
    report('missing component', where, `no src/components/*.astro named "${name}"`);
  }
}

// ---------- Markup (.astro)

const markupClasses = (source) => {
  const found = [];
  for (const [, value] of source.matchAll(/\sclass="([^"]*)"/g)) found.push(...value.split(/\s+/));
  for (const [, list] of source.matchAll(/class:list=\{([\s\S]*?)\}\s*[\s>/]/g)) {
    for (const [, value] of list.matchAll(/["']([\w\s-]+)["']/g)) found.push(...value.split(/\s+/));
    for (const [, key] of list.matchAll(/([a-z][\w-]*)\s*:/g)) found.push(key);
  }
  return found.filter((c) => c && /^-?[a-zA-Z_][\w-]*$/.test(c));
};

const dataAttributes = new Set();

for (const file of walk(join(root, 'src'), '.astro')) {
  const where = rel(file);
  if (isProtected(kebab(basename(file, '.astro')))) continue;
  const source = readFileSync(file, 'utf8');
  for (const cls of new Set(markupClasses(source))) {
    checkName(cls, where, 'class');
    // A component root or an element styled by its text role only keeps its class, unstyled
    const ownElement = componentNames.has(cls) || [...componentNames].some((c) => cls.startsWith(c + '-'));
    if (!definedClasses.has(cls) && !isState(cls) && !ownElement) {
      report('undefined class', where, `.${cls} is styled nowhere: a JS hook must be a data-* attribute`);
    }
  }
  // Every paragraph carries its text role: never rely on the body styles
  for (const [tag] of source.matchAll(/<p(?=[\s>])[^>]*>/g)) {
    const classes = (tag.match(/\sclass="([^"]*)"/)?.[1] ?? '').split(/\s+/);
    const styled = classes.some((c) =>
      config.textRoles.includes(c) || c === 'visually-hidden' ||
      config.ownTypography.some((n) => c === n || c.startsWith(n + '-')));
    if (!styled) report('paragraph without text role', where, `${tag.replace(/\s+/g, ' ')}: add a text-* role`);
  }
  for (const [, attribute] of source.matchAll(/\sdata-([a-z][\w-]*)/g)) {
    dataAttributes.add(attribute);
    checkName(attribute, where, 'attribute');
  }
}

// ---------- JS

const jsFiles = walk(join(root, 'public/js'), '.js');
for (const file of jsFiles) {
  const name = basename(file, '.js');
  const where = rel(file);
  if (isProtected(name)) continue;
  const source = readFileSync(file, 'utf8');

  for (const [, , selector] of source.matchAll(/\b(?:querySelector(?:All)?|closest|matches)\(\s*(['"`])(.*?)\1/g)) {
    // Language and composition classes name the structure, not the look: allowed (engineer view)
    // View transition classes (::view-transition-group(*.name)) are not CSS classes
    const classes = [...selector.replace(/\[[^\]]*\]/g, '').replace(/::view-transition-[a-z-]+\([^)]*\)/g, '').matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((c) => c[1]);
    if (classes.some((c) => !config.base.includes(c) && !config.composition.includes(c))) {
      report('JS targets a class', where, `${selector}: use a data-* attribute`);
    }
  }
  if (/getElementsByClassName\(/.test(source)) report('JS targets a class', where, 'getElementsByClassName: use a data-* attribute');

  for (const [, method, , cls] of source.matchAll(/classList\.(add|remove|toggle|contains)\(\s*(['"`])([^'"`]+)\2/g)) {
    if (!isState(cls)) report('JS non-state class', where, `classList.${method}('${cls}'): JS only toggles is-* and has-*`);
  }
  for (const [, , value] of source.matchAll(/className\s*=\s*(['"`])([^'"`$]+)\1/g)) {
    value.split(/\s+/).forEach((cls) => cls && checkName(cls, where, 'class'));
  }
  for (const [, attribute] of source.matchAll(/data-([a-z][\w-]*)/g)) dataAttributes.add(attribute);

  const known =
    config.jsEntries.includes(name) ||
    componentNames.has(name) ||
    // A component's script split in parts: print-table-develop.js
    [...componentNames].some((c) => name.startsWith(c + '-')) ||
    [...dataAttributes].some((a) => a === name || a.startsWith(name + '-'));
  if (!known) report('JS file name', where, `"${name}" is neither a component nor a data-${name} behaviour`);
}

// ---------- Output

const total = [...issues.values()].reduce((sum, set) => sum + set.size, 0);
const label = strict ? 'strict' : 'warning mode';

if (total === 0) {
  console.log(`✓ Naming check (${label}): no issue.`);
} else {
  console.log(`\nNaming check (${label}): ${total} issues. Rules: CLAUDE.md "CSS naming", lists: naming.json\n`);
  for (const [rule, lines] of [...issues].sort((a, b) => b[1].size - a[1].size)) {
    console.log(`  ${rule} (${lines.size})`);
    const shown = showAll ? [...lines] : [...lines].slice(0, 5);
    shown.forEach((line) => console.log(`    ${line}`));
    if (shown.length < lines.size) console.log(`    … ${lines.size - shown.length} more (npm run check:naming)`);
  }
  console.log('');
}

process.exit(strict && total > 0 ? 1 : 0);
