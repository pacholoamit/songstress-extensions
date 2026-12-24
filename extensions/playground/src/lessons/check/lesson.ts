import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'check',
  track: 'shipping',
  title: 'The check',
  covers: ['MANIFEST_PROFILES', 'readScreen', 'readPanel', 'readStatus', 'readAction', 'cli:check', 'cli:--profile'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`songstress check` reads each manifest as a server does when it installs one, and says what its release is called. `--profile listing` adds what a listing needs on top.',
    'It exits 0 when everything passes, 1 when a check fails, and 2 for an option it does not know, so CI runs it. In your tests, `readScreen`, `readPanel`, `readStatus` and `readAction` read a tree or an action as every app does.',
    'Check Playground’s own manifest.',
  ],
  do: [{ text: 'Check Playground under both profiles.' }, { text: 'Make the listing refuse it.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Check before you push', path: '/docs/develop/testing#check-before-you-push' },
    { title: 'Every validation code', path: '/docs/develop/validation' },
  ],
  test: [{ choose: 'Profile', option: 'Listing' }, { change: 'Keep its screenshots', to: false }, { expect: 'text', text: 'It exits 1' }, { expect: 'done' }],
}
