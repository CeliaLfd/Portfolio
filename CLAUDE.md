<!-- Technical stack only. Copy, design and ways of working: instructions of the "Portfolio" Claude project. -->
# Portfolio: technical stack

Root: V1, live. `V2/`: the redesign, a standalone Astro project (see `V2/CLAUDE.md`). `_refonte/`: standalone HTML mockups, not production code.

## Stack

- Astro 7, static site. Node: version in `.nvmrc`.
- Native CSS, tokens in `src/styles/global.css`. No CSS framework.
- Native JS: ES modules in `public/js/`, served without bundler or hash. If the browser keeps an old version, reload with `?v=…`.
- Case study media live in `src/assets/case-studies/` and are always loaded through `asset()` (`src/lib/asset.ts`).

## Commands

- `source ~/.nvm/nvm.sh && nvm use`, then `npm run build` from the root or from `V2/`. No tests, no linter: the build is the only automated check. It fails if a media file is missing.
- Dev server: Célia runs it herself (V2 on localhost:4321). `/serve` starts V1.

## Conventions

- New component: `src/components/Name.astro`, its CSS imported in `src/styles/style.css` (order matters), its JS in `public/js/`, started by `main.js`. Its `init()` returns early when its elements are not on the page.
- No hard-coded value when a token exists.
- Bilingual: `.en` / `.fr` for text; `data-alt-fr`, `data-label-fr` and `<title data-fr>` for attributes (`public/js/lang.js`).
- `--bp-mobile` (750px) is read by JS, but media queries hard-code 750px: keep both in sync.
- Check in the browser on desktop and below 750px, with the keyboard, and with `prefers-reduced-motion`.
- Commits: gitmoji + imperative, in English.

## Do not modify

- Never `git push`. Preprod follows `main` (`.github/workflows/preprod-alias.yml`); production only changes through a manual "Promote" in Vercel.
- Only on explicit request: `vercel.json`, `public/robots.txt`, `.github/`.
- Never: `_sources/`, `.env*`, `.vercel/`, `dist/`, `.astro/`, `node_modules/`.
