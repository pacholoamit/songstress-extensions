import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'async',
  track: 'state',
  title: 'Waiting on promises',
  covers: ['useAsync'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    "Most of what you ask Songstress answers later, as a promise. `useAsync(load, deps)` runs `load` when the component shows and again when a dependency changes, and gives you three states to draw: `loading`, `data` and `error`.",
    'Draw each one: a skeleton while it waits, what came, or what went wrong with a way to try again. `reload()` asks once more with the same dependencies.',
  ],
  do: [{ text: 'Press "Load" and watch it wait.' }, { text: 'Press "Fail on purpose", then read why.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'State', path: '/docs/develop/state#state' }],
  test: [
    { press: 'Load' },
    { wait: 'on the client side', seconds: 3 },
    { press: 'Fail on purpose' },
    { wait: 'It did not load', seconds: 3 },
    { expect: 'done' },
  ],
}
