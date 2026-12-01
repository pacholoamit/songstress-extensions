import { defineConfig } from 'vitest/config'

// Node environment only: each extension's code is written for the server's
// sandbox, which has no DOM. The SDK's mock host (songstress/testing) answers
// what the code asks Songstress for. sdk/ and theme/ run their own suites.
// An extension with many tests keeps them beside its code (src/) and in a
// test/ folder of its own, as Playground does.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['*.test.ts', '*/*.test.ts', 'extensions/*/*.test.ts', 'extensions/*/test/*.test.ts', 'extensions/*/src/**/*.test.{ts,tsx}'],
    exclude: ['sdk/**', 'theme/**', 'node_modules/**'],
    fsModuleCachePath: 'node_modules/.vitest-cache',
  },
})
