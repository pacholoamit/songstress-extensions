import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'library-items',
  track: 'collections',
  title: "Songstress's own items",
  covers: ['SongItem', 'AlbumItem', 'ArtistItem', 'PlaylistItem', 'PlayButton', 'action:play', 'action:queue'],
  needs: ['library.read', 'listening.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    '`SongItem`, `AlbumItem`, `ArtistItem` and `PlaylistItem` draw something of the library as Songstress draws it everywhere, by its library id, with its own menu and press. A song is a row of a list; the rest are cards of a shelf.',
    'Any control can queue or play library songs with an action. `queue` adds after the song playing and never touches it. `play` replaces what plays, so here it shows only while nothing does, beside `PlayButton`, Songstress\'s own Play.',
  ],
  do: [{ text: 'Put a song next in your queue.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Library items in the docs', path: '/docs/develop/components/library' },
    { title: 'Play buttons in the docs', path: '/docs/develop/components/library#playbutton' },
  ],
  test: [{ press: 'Play it next' }, { expect: 'done' }],
}
