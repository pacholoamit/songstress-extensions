import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'provider-scrobble',
  track: 'providers',
  title: 'Scrobbles and radio',
  covers: ['providers.scrobble.register', 'providers.recommend.register'],
  needs: ['providers'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A `scrobble` source is told of each play a member finishes, and may hear `nowPlaying` too. It needs `listening.read`, and hears only the members who said yes to it.',
    'A `recommend` source answers songs like a seed, an artist’s radio or a mix, by name and with a score: Songstress matches them to the library. Here both run in place; turned on, the source hears your real plays.',
  ],
  do: [{ text: 'Scrobble a practice play.' }, { text: 'Ask for songs like it.' }],
  code: [
    { tab: 'server.ts', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Scrobble', path: '/docs/develop/providers#scrobble' },
    { title: 'Recommend', path: '/docs/develop/providers#recommend' },
  ],
  test: [
    { expect: 'text', text: 'Plays the source keeps for you: 0' },
    { press: 'Scrobble in place' },
    { expect: 'text', text: 'Plays the source keeps for you: 1' },
    { press: 'Songs like it' },
    { expect: 'text', text: '3 songs like it, by name and score' },
    { expect: 'done' },
  ],
}
