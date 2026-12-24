import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'library-write',
  track: 'data',
  title: 'In your name',
  covers: [
    'library.createPlaylist',
    'library.updatePlaylist',
    'library.addToPlaylist',
    'library.removeFromPlaylist',
    'library.movePlaylistSong',
    'library.deletePlaylist',
    'library.setFavorite',
    'library.setRating',
    'permission:library.write',
  ],
  needs: ['library.write', 'library.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'With `library.write` and each member’s own yes, server code makes and changes that member’s own playlists, marks favourites and rates, as they would. A smart playlist and another member’s are out of reach. 200 songs a call, 60 changes a minute; Activity tells the member.',
    'Here every press changes one private playlist this lesson makes, “Playground practice”, and deleting it is the way back. `setFavorite` and `setRating` are shown, not run: Playground leaves your marks alone.',
  ],
  do: [
    { text: 'Make the practice playlist, and add two songs.' },
    { text: 'Move a song to the top.' },
    { text: 'Delete the practice playlist.' },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Marks', file: 'marks.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'A member’s library, in their name', path: '/docs/develop/data#a-members-library-in-their-name' }],
  test: [
    { press: 'Make “Playground practice”' },
    { expect: 'text', text: 'Made “Playground practice”' },
    { press: 'Add two songs to it' },
    { expect: 'text', text: 'Added ' },
    { press: 'Move the last song to the top' },
    { expect: 'text', text: 'to the top' },
    { press: 'Delete “Playground practice”' },
    { expect: 'text', text: 'Deleted “Playground practice”' },
    { expect: 'done' },
  ],
}
