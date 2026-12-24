import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'provider-metadata',
  track: 'providers',
  title: 'Facts and pictures',
  covers: ['providers.metadata.register', 'providers.artwork.register', 'providers.artistInfo.register'],
  needs: ['providers'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'Three kinds fill in what a library lacks. `metadata` answers an artist’s releases and top tracks, a release’s tracks, and a track’s missing facts. `artwork` answers an artist’s photo and an album’s cover; `artistInfo` a biography and similar artists.',
    'The server asks them for itself and keeps what they answer, with a `credit` for whoever made a picture or words. Playground’s answer it nothing, so they run in place here.',
  ],
  do: [{ text: 'Ask for an artist’s releases.' }, { text: 'Ask for a cover.' }, { text: 'Ask for a biography.' }],
  code: [
    { tab: 'server.ts', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Metadata', path: '/docs/develop/providers#metadata' },
    { title: 'Artwork', path: '/docs/develop/providers#artwork' },
    { title: 'ArtistInfo', path: '/docs/develop/providers#artistinfo' },
  ],
  test: [
    { press: 'Their releases' },
    { expect: 'text', text: '1 release, by the source’s own ids' },
    { press: 'A cover' },
    { expect: 'text', text: 'With a credit: Made up for Playground' },
    { press: 'Their biography' },
    { expect: 'done' },
  ],
}
