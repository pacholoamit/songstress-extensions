import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'provider-lyrics',
  track: 'providers',
  title: 'Lyrics sources',
  covers: ['providers.lyrics.register'],
  needs: ['providers'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A lyrics source answers `find(song)`: lines that each carry a `startS` (synced), lines without (plain), `instrumental`, or `none`. Songstress keeps 2,000 lines of 500 characters at most, synced only when every line has its time, in order.',
    'The server asks it in its nightly pass, never while a song plays, and writes an answer only to a track with no lyrics. Playground’s source answers that pass with `none`: here it runs in place.',
  ],
  do: [{ text: 'Find the lyrics of a practice song.' }, { text: 'Ask for one it has no words for.', optional: true }],
  code: [
    { tab: 'server.ts', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Lyrics', path: '/docs/develop/providers#lyrics' },
    { title: 'The rules', path: '/docs/develop/providers#the-rules' },
  ],
  test: [
    { choose: 'Song', option: 'C Major Scale' },
    { press: 'Find in place' },
    { expect: 'text', text: 'Synced: 8 lines' },
    { expect: 'done' },
  ],
}
