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
    '`menus` puts a declared command in Songstress’s own menus, up to ten items a place: the eleven of `MENU_LOCATIONS`, from a song’s menu to the sidebar’s. On a phone an extension’s items share one Extensions submenu, and there is no sidebar menu.',
    'The command is handed what the menu was opened on, and `CommandContext.location`. A `when` may read `favorite` in the menus of songs, albums, artists, the queue and the player, and `kind` in a search result’s.',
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
