# V2: technical stack

Same stack as V1. Standalone Astro project: run commands from `V2/`. Not versioned or deployed yet.

## Palette and views

- One palette, the V1's: the semantic tokens of `src/styles/global.css` (`--bg`, `--ink`, `--accent`…). Components only use these names. Light only.
- Two reading views on `html[data-reading]`: `designer` (default) and `engineer`. Switch in the header (`ViewSwitch`), E to toggle, Esc to leave; kept for the visit (sessionStorage), set before the first paint by the inline script in `src/layouts/Layout.astro`.
- Engineer view (`public/js/engineer.js`, `src/styles/engineer.css`, `EngineerView.astro`), colors of the V1 Inspect mode. Always on: the grid, the names of the outermost `data-component` (atoms listed in `ATOMS` excluded), the distances between the children of each section's `.container`. On mouse hover only: the inspector (size, font, color, background, padding, gap, radius, with their tokens). Never show contrast ratios or WCAG levels.

## Component tokens

- A standalone component has its own tokens, named category-concept-variant (`--color-surface-inverse`, `--radius-item`). Reference: `src/styles/photo-actions.css`.
- `ComponentSpec` reads its values from the CSS (`public/js/component-spec.js`): never write them by hand in the markup.

## Do not modify

- `DoubleExposure` (component, CSS and JS): set aside, keep it. Used by no page; it still refers to the former ambiances.
