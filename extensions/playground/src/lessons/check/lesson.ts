import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'check',
  track: 'shipping',
  title: 'The check',
  covers: ['MANIFEST_PROFILES', 'readScreen', 'readPanel', 'readStatus', 'readAction', 'cli:check', 'cli:--profile'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`songstress check` reads each manifest as a server does when it installs one; `--profile listing` adds what a listing needs.',
    'It exits 0 when all passes, 1 when a check fails, 2 for an option it does not know. In a test, `readScreen`, `readPanel`, `readStatus` and `readAction` read what you draw as every app does.',
    'A warning fails nothing: `REGISTER_UNASKED`, a hook whose permission you never asked for; `ENGINE_LIMIT_NEWER`, more than your oldest host takes; `VIEW_LEFT_OUT`, what a view leaves out; `COMMAND_ANY_MEMBER`, a settings button that leaves `admin` unsaid.',
  ],
  do: [{ text: 'Check Playground under both profiles.' }, { text: 'Make the listing refuse it.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Check before you push', path: '/docs/develop/testing#check-before-you-push' },
    { title: 'Every validation code', path: '/docs/develop/validation' },
  ],
  test: [{ choose: 'Profile', option: 'Listing' }, { change: 'Keep its screenshots', to: false }, { expect: 'text', text: 'It exits 1' }, { expect: 'done' }],
}
