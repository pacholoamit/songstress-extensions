import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'pages',
  track: 'surfaces',
  title: 'Pages',
  covers: ['ui.pages.register', 'ui.navigate', 'action:navigate', 'to:page', 'to:library', 'contributes:pages'],
  runs: { web: true, desktop: true, phone: true, store: true },
  since: '0.1.14',
  explain: [
    'A page is a screen of its own, declared under `pages` with the entry that renders it. Its renderer, given to `ui.pages.register`, is told who looks, in which app, and the `params` it was opened with: its `RenderContext`.',
    'A `navigate` action opens it when a button is pressed, and `present: "sheet"` lays it over the screen it came from. Client code may call `ui.navigate` too, within five seconds of a press of the extension’s. `{ library: \'album\', id }` opens Songstress’s own page of an album.',
  ],
  do: [{ text: 'Open the practice page as a page.' }, { text: 'Open it again as a sheet.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Pages', path: '/docs/develop/interface#pages' },
    { title: 'Actions', path: '/docs/develop/interface#actions' },
  ],
  test: [
    { press: 'Open as a page' },
    { press: 'Back to the lesson' },
    { press: 'Open as a sheet' },
    { expect: 'text', text: 'The renderer was opened as: page, sheet' },
    { expect: 'done' },
  ],
}
