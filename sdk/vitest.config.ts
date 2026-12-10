import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Node environment only: the validator and the SDK's shim touch no DOM, which
// is what lets them run in a browser, in a sandbox and on a server alike.
// Mirrors packages/config/vitest.config.ts. The component runtime's own
// tests are TSX: JSX compiles to songstress/ui's runtime, which resolves to
// this package's own sources.
const ui = (file: string) => fileURLToPath(new URL(`./src/${file}`, import.meta.url))

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic', importSource: 'songstress/ui' } },
  resolve: {
    alias: [
      { find: /^songstress\/ui$/, replacement: ui('ui.ts') },
      { find: /^songstress\/ui\/(.+)$/, replacement: ui('ui/$1.ts') },
    ],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    // Preact is bundled into the SDK (dist/chunks), so each copy of the
    // runtime has a Preact of its own: a test that resets its modules
    // (vi.resetModules) and imports an entry again holds two of each, as an
    // author's does. Left to Node's own loader, Preact would be one copy
    // shared by both runtimes, which no built package is.
    server: { deps: { inline: ['preact'] } },
    // Its own module cache: one shared with another package's suite, which
    // turbo runs at the same time, crashes both at startup after a lockfile
    // change (see packages/app/vitest.config.ts).
    fsModuleCachePath: 'node_modules/.vitest-cache',
  },
})
