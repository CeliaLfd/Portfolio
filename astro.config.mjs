import { defineConfig } from 'astro/config'

export default defineConfig({
  // Links marked data-astro-prefetch (the home case study cards) load their
  // page in the background once visible: the cover transition (transitions.css)
  // needs the next page to be ready as soon as it is clicked.
  prefetch: { prefetchAll: false, defaultStrategy: 'viewport' },
})
