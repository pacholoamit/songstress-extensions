import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'errors',
  track: 'start',
  title: 'Errors',
  covers: ['SongstressError', 'ProviderFailure'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A call that fails rejects with a `SongstressError`, and its `code` says why: `invalid`, `permission-denied`, `limit-exceeded`, `not-available`, `failed`, or `no-host` when no Songstress runs the code, as in a test without the mock host.',
    'Read `error.code`, never `instanceof`: a refusal crosses the sandbox as data. A provider that cannot answer throws a `ProviderFailure`: `rate-limited`, `sign-in-required`, `not-configured` or `unavailable`.',
    'Make each call below fail, and read what it says.',
  ],
  do: [{ text: 'Make each of the three calls fail.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Rules for every call', path: '/docs/develop/api#rules-for-every-call' },
    { title: 'Every limit', path: '/docs/develop/api#limits' },
  ],
  test: [
    { press: 'Ask for a badge of -1' },
    { press: 'Fetch from a host not named' },
    { press: 'Write a file of 513 KiB' },
    { expect: 'text', text: 'permission-denied' },
    { expect: 'done' },
  ],
}
