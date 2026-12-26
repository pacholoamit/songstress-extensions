import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'provider-play',
  track: 'providers',
  title: 'Play and download',
  covers: ['providers.play.register', 'providers.download.register', 'testing:MockHost.setPlay'],
  needs: ['providers'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Both answer where audio is, never the audio. `play` resolves a track its own search found to one whole file, for radio and mixes before the song is in the library. `download` checks a song, then locates a quality its manifest lists: one file, or segments.',
    'Songstress fetches the audio under the extension’s `network` permission, or from a server at home under `network.local`. The admin turns each on, and allows AAC and MP3 beside FLAC and ALAC. Here they run in place, with addresses that lead nowhere.',
  ],
  do: [{ text: 'Find where a track plays from.' }, { text: 'Check a download, then locate it.' }],
  code: [
    { tab: 'server.ts', file: 'server.ts' },
    { tab: 'Test', file: 'play.test.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Play', path: '/docs/develop/providers#play' },
    { title: 'Download', path: '/docs/develop/providers#download' },
  ],
  test: [
    { press: 'Where it plays from' },
    { expect: 'text', text: 'One ogg file' },
    { press: 'Check for a download' },
    { expect: 'text', text: 'Available, as c-major' },
    { press: 'Locate it' },
    { expect: 'text', text: 'One flac file' },
    { expect: 'done' },
  ],
}
