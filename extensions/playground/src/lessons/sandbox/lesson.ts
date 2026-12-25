import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'sandbox',
  track: 'start',
  title: 'The sandbox',
  covers: ['UI_CAPS', 'SURFACE_CAPS'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Your code runs with the JavaScript language and the `songstress` API, and nothing else: no `fetch` (use `songstress.net.fetch`), no DOM, no Node.js, no `eval`. What crosses to Songstress is JSON: no functions, dates or bytes.',
    'Every call is counted and has its limits: a call on the server has 64 MiB and its own time, a tree `UI_CAPS`, a state set from code `SURFACE_CAPS`. Past one, a call answers `limit-exceeded`.',
    'Try what is left out, then read the limits.',
  ],
  do: [{ text: 'Try eval and fetch, and read the answers.' }, { text: 'Open each group of limits.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Limits', file: 'limits.tsx' },
  ],
  docs: [
    { title: 'The sandbox', path: '/docs/develop#the-sandbox' },
    { title: 'Every limit', path: '/docs/develop/api#limits' },
  ],
  test: [
    { press: 'Try eval' },
    { press: 'Try fetch' },
    { expect: 'text', text: 'fetch: It threw TypeError' },
    { change: 'Limits', to: 'tree' },
    { change: 'Limits', to: 'state' },
    { change: 'Limits', to: 'store' },
    { change: 'Limits', to: 'package' },
    { expect: 'done' },
  ],
}
