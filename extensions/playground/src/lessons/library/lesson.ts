import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'library',
  track: 'data',
  title: 'The library',
  covers: [
    'library.listSongs',
    'library.listAlbums',
    'library.listArtists',
    'library.listGenres',
    'library.listPlaylists',
    'library.getSong',
    'library.getAlbum',
    'library.getArtist',
    'library.getPlaylist',
    'library.getAlbumSongs',
    'library.getPlaylistSongs',
    'library.search',
    'permission:library.read',
    'permission:listening.playlists',
  ],
  needs: ['library.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'With `library.read`, the five `list…` calls answer a page at a time, in either entry: its `items`, the `total`, and `nextOffset` while more follow. A page is 50 by default, 100 at most, in the order `sort` names.',
    'Server code also reads one item by its id, an album’s or a playlist’s songs, and a `search` by text. Your own private playlists need your yes to `listening.playlists`, and on the server your `{ userId }`. What shows here stays here.',
  ],
  do: [
    { text: 'Load a second page.' },
    { text: 'Open one to read it on the server.' },
    { text: 'Search the library from the server.', optional: true },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Reading more, on either side', path: '/docs/develop/data#reading-more-on-either-side' },
    { title: 'The library and members', path: '/docs/develop/api#the-library-and-members' },
  ],
  test: [
    { choose: 'What', option: 'Albums' },
    { expect: 'text', text: 'Showing 5 of 7' },
    { press: 'Load more' },
    { expect: 'text', text: 'Showing 7 of 7' },
    { press: 'Kind of Blue' },
    { expect: 'text', text: 'Opened on the server: Kind of Blue' },
    { expect: 'done' },
  ],
}
