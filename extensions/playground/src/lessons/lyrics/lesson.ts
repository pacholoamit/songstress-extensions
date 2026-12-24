import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'lyrics',
  track: 'data',
  title: 'Lyrics',
  covers: ['library.getLyrics', 'hooks.onLyricsLine', 'hook:onLyricsLine'],
  needs: ['listening.read', 'library.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    '`library.getLyrics` answers what the library holds of a song’s lyrics: synced lines first, each with its `startS`, else plain ones, else `null`. It never starts a search for them.',
    '`hooks.onLyricsLine` tells client code each synced line as it starts, and `null` between two, with your yes to `listening.read`. It is quiet while you listen privately. Playground plays nothing here: you play a song yourself.',
  ],
  do: [{ text: 'Play a song that has synced lyrics.' }, { text: 'Let it play on until a line is sung.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Reading more, on either side', path: '/docs/develop/data#reading-more-on-either-side' },
    { title: 'Client hooks', path: '/docs/develop/hooks#client-hooks' },
  ],
  test: [
    { expect: 'text', text: 'Play a song in Songstress first' },
    { app: 'play' },
    { expect: 'text', text: 'Purple Rain, synced' },
    { app: 'sing line' },
    { expect: 'text', text: 'Sung now' },
    { expect: 'done' },
  ],
}
