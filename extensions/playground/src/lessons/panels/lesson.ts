import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'panels',
  track: 'surfaces',
  title: 'Panels',
  covers: ['ui.panels.register', 'PANEL_LOCATIONS', 'panel:home', 'panel:now-playing', 'panel:album', 'panel:artist', 'panel:playlist', 'contributes:panels'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A panel is a section of Songstress’s own screen: Home, an album’s, an artist’s or a playlist’s page, or the player’s Related tab on the web and the desktop, the five of `PANEL_LOCATIONS`. Up to ten, each declared at one `location`, drawn by its renderer and held to its `when`.',
    'The renderer is told the page it is on: whole with `library.read`, by id alone without. In the player it is told the song playing, with `listening.read` and the member’s yes, never while they listen privately.',
  ],
  do: [
    { text: 'Show the practice panels, then find one.' },
    { text: 'Find one in a second place.' },
    { text: 'On the web or desktop, find the player’s.', optional: true },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Panels', path: '/docs/develop/interface#panels' },
    { title: 'Conditions', path: '/docs/develop/interface#conditions' },
  ],
  test: [
    { change: 'Show the practice panels', to: true },
    { expect: 'text', text: 'Not drawn yet' },
    { expect: 'text', text: 'Told Lemonade' },
    { expect: 'text', text: 'Told Purple Rain' },
    { expect: 'done' },
  ],
}
