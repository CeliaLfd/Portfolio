# V2: technical stack

Same stack as V1. Standalone Astro project: run commands from `V2/`. Not deployed yet.

## Palette and views

- One palette, the V1's: the semantic tokens of `src/styles/tokens.css` (`--background`, `--ink`, `--accent`…). Components only use these names. Light only.
- Two reading views on `html[data-reading]`: `designer` (default) and `engineer`. Switch in the header (`ViewSwitch`), E to toggle, Esc to leave; kept for the visit (sessionStorage), set before the first paint by the inline script in `src/layouts/Layout.astro`.
- Engineer view (`public/js/engineer.js`, `src/styles/components/engineer.css`, `Engineer.astro`), colors of the V1 Inspect mode. Always on: the grid, the names of the outermost `data-component` (atoms listed in `ATOMS` excluded), the distances between the children of each section's `.container`. On mouse hover only: the inspector (size, font, color, background, padding, gap, radius, with their tokens). Never show contrast ratios or WCAG levels.

## CSS naming

Closed lists (lexicon, abbreviations, element words, variants, composition, utilities, text roles): `naming.json`. `npm run build` runs `scripts/check-naming.mjs` first; `npm run check:naming` lists every issue. Strict mode: any issue fails the build.

- Name the content and its format, never the look nor the art direction. Test: if the art direction changed, would the name still be true?
- One term per concept, from the lexicon: `case-study` (never project, frame, cs), `photo`, `screenshot`, `cover`. UI copy may use other words.
- No abbreviations, in classes, tokens, data attributes and file names: `button`, `--space-1`, `visually-hidden`.
- Single hyphens only: no `__`, no `--` in a class name.
- Layers in `src/styles/`: `tokens.css`, `base.css`, `composition.css` (`stack`, `cluster`, `grid`, `split`), `utilities.css` (property and token: `gap-1`, `align-center`), `text.css` (text roles `text-*`), `components/` (blocks of one case study in `components/<case-study>/`), `pages/`.
- A component has one name everywhere: `Name.astro`, `components/name.css`, `public/js/name.js`, `.name`, `data-component="Name"`. Blocks written as classes in page markup (`chapter`, `screenshot`…) or built by JS have no `.astro`: list them in `cssComponents`.
- Classes: `.name`, `.name-element` (one word), `.name-variant` (closed list, always next to `.name`). States: `is-*`, `has-*`.
- No component name starts with another component name followed by a hyphen.
- Element words: one per role (`title`, never heading; `tag`, never pill…). Illustration elements may name what they depict (`contact-card-stamp`).
- A component styles only its own classes, never its own outer margin, width or position: its parent places it (composition and `gap-*`).
- Typography: a text role in the markup (`class="need-card-title text-title-small"`); component CSS declares no font property, except the components listed in `ownTypography`. Every `<p>` carries a text role (`text-body` for running text), never the body styles, unless its class belongs to `ownTypography` or it is `visually-hidden`.
- Line height: one per font size, `--line-height-<size>` (4px grid) in `tokens.css`, `--line-height-fluid` for `clamp()` sizes. Same font size, same line height. Only a single-line figure or glyph may use 1 or less.
- JS finds elements through `data-*` attributes only (`data-carousel-list`, `data-reveal`), named after the component or the behaviour (its file name), never through classes, except the language (`.en`, `.fr`) and composition (`.container`) ones. It toggles only `is-*` and `has-*`. The language is `<html lang>`; `has-js` on `<html>` scopes the hidden states of animations.

## Component tokens

- A standalone component has its own tokens, named category-concept-variant (`--color-surface-hover`, `--radius-item`). Reference: `src/styles/components/photo-actions.css`.
- The panels of `ComponentComparison` are a second design system, apart from the portfolio's: their foundations (space, fonts, line heights, radii) are set with their own values on `.component-comparison-panel`, never read from `tokens.css`, and they use no site text role. The section's layout and the texts under the panels stay on the site tokens.
- `ComponentSpec` reads its values from the CSS (`public/js/component-spec.js`): never write them by hand in the markup.
