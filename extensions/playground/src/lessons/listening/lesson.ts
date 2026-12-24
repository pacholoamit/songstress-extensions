import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'listening',
  track: 'data',
  title: 'Your listening',
  covers: ['listening.history', 'listening.top', 'listening.now', 'permission:listening.history'],
  needs: ['listening.history', 'listening.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'This lesson reads your own listening, as you, and shows it only here. `listening.top` answers your songs, artists or albums played most in a `period`; `listening.history` your plays, newest first, a page at a time; `listening.now` what you play now, and on which device.',
    'Each needs your own yes: the past to `listening.history`, the moment to `listening.read`. While you listen privately nothing of it is told: `now` answers `null`, and those plays are in no list. Server code names the member with `{ userId }`.',
  ],
  do: [{ text: 'Switch the period of your top artists.' }, { text: 'Read your older plays.', optional: true }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Reading more, on either side', path: '/docs/develop/data#reading-more-on-either-side' },
    { title: 'Listening privately', path: '/docs/develop/data#listening-privately' },
  ],
  test: [
    { expect: 'text', text: 'Your top artists this week' },
    { choose: 'Period', option: 'This year' },
    { expect: 'text', text: 'Your top artists this year' },
    { expect: 'done' },
  ],
}
