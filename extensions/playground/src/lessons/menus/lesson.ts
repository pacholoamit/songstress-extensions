import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'menus',
  track: 'surfaces',
  title: 'Menus',
  covers: [
    'MENU_LOCATIONS',
    'menu:song/context',
    'menu:album/context',
    'menu:artist/context',
    'menu:playlist/context',
    'menu:queue/item',
    'menu:player/actions',
    'menu:genre/context',
    'menu:search/result',
    'menu:sidebar',
    'contributes:menus',
    'when:favorite',
    'when:kind',
  ],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.13',
  explain: [
    '`menus` puts a declared command in Songstress’s own menus, the eleven of `MENU_LOCATIONS`, up to ten items in each. On a phone they share one Extensions submenu, and there is no sidebar menu.',
    'The command is handed what the menu was opened on, whole or by its id alone, or `null` once the library lost it; `context.kind` says `song`, `album`, `artist` or `playlist`, and `context.location` which menu.',
    'A `when` may read `favorite` in a song’s, an album’s, an artist’s, the queue’s and the player’s, and `kind` in a search result’s.',
  ],
  do: [
    { text: 'Run the practice item of Playground from any menu.' },
    { text: 'Run it from a second kind of menu.' },
    { text: 'Run it from the player while a favourite plays.', optional: true },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    {
      tab: 'songstress.json',
      file: 'piece.json',
      paths: ['commands', 'song/context', 'album/context', 'artist/context', 'playlist/context', 'genre/context'].map((path) =>
        path === 'commands' ? 'contributes.commands' : `contributes.menus.${path}`,
      ),
    },
    {
      tab: 'More places',
      file: 'piece.json',
      paths: ['queue/item', 'search/result', 'player/actions', 'sidebar'].map((path) => `contributes.menus.${path}`),
    },
  ],
  docs: [
    { title: 'Menus', path: '/docs/develop/commands#menus' },
    { title: 'Conditions', path: '/docs/develop/interface#conditions' },
  ],
  test: [
    { change: 'Show the practice menus', to: true },
    { open: 'menu', kind: 'song/context', command: 'menus-try' },
    { expect: 'text', text: 'Ran from: song/context' },
    { open: 'menu', kind: 'album/context', command: 'menus-try' },
    { expect: 'text', text: 'Ran from: song/context, album/context' },
    { expect: 'done' },
  ],
}
