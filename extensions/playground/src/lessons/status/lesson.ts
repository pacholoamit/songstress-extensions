import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'status',
  track: 'surfaces',
  title: 'Status items',
  covers: ['ui.status.register', 'ui.status.set', 'contributes:status'],
  runs: { web: true, desktop: true, phone: false, store: false },
  elsewhere: {
    title: 'Status items draw on the web and desktop apps',
    text: 'Open this lesson in the web app or the desktop app: a status item sits in their player bar. A phone’s player is Songstress’s own and draws none: what an extension shows there goes in a panel, a page or a notice.',
  },
  since: '0.1.13',
  explain: [
    'A status item is the extension’s state at a glance, in the player bar of the web and desktop apps: a few words, an icon, a tone, and what a tap does. Up to two. Its renderer draws it for the song playing.',
    '`ui.status.set` shows a status from code in place of the renderer’s answer, where the item shows, until `null` hands it back. Client code sets it in its own app; the server entry for one member or every member.',
  ],
  do: [
    { text: 'Show the practice status, then tap it.' },
    { text: 'Set it from code.' },
    { text: 'Hand it back to its renderer.' },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Status items', path: '/docs/develop/status-and-context' },
    { title: 'Conditions', path: '/docs/develop/interface#conditions' },
  ],
  test: [
    { change: 'Show the practice status', to: true },
    { expect: 'text', text: 'Tapped, told Purple Rain' },
    { press: 'Set it from code' },
    { press: 'Hand it back' },
    { expect: 'text', text: 'Its renderer draws it again' },
    { expect: 'done' },
  ],
}
