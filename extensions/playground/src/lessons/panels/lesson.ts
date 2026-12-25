import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'panels',
  track: 'surfaces',
  title: 'Panels',
  covers: ['ui.panels.register', 'PANEL_LOCATIONS', 'panel:home', 'panel:now-playing', 'panel:album', 'panel:artist', 'panel:playlist', 'contributes:panels'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A panel is a section of Songstress’s own screen, at one of the five `PANEL_LOCATIONS`: Home, an album’s, an artist’s or a playlist’s page, or the player’s Related tab on the web and the desktop. Up to ten, each held to its `when`.',
    'Its renderer is told the page it is on: with `library.read` an album or an artist, and a playlist whole or by its id alone. In the player it is told the song playing, with the member’s yes to `listening.read`, never while they listen privately.',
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
