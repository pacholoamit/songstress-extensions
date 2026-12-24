import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'server-once',
  track: 'state',
  title: 'On the server',
  covers: [],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'The same JSX renders on the server, once, with its first values: a server keeps no state between two looks at a page, and runs no effect. Start the file with `/** @jsxImportSource songstress/ui/server */`.',
    'Its handlers are actions, and a function is refused. A switch’s `invoke` runs the command with the value chosen as `input.value`; the command keeps it, and the app draws the page again once the command ends.',
    'An app older than API 0.1.17 draws it only when told: the command calls `ui.refresh` when `context.client?.capabilities.redraws` is missing.',
  ],
  do: [{ text: 'Open the server’s page.' }, { text: 'Flip its switch on, then off.' }],
  code: [
    { tab: 'Server', file: 'server.tsx' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'On the server, once', path: '/docs/develop/state#on-the-server-once' }],
  test: [
    { press: 'Open the server’s page' },
    { change: 'Loud, on the server', to: true },
    { change: 'Loud, on the server', to: false },
    { expect: 'text', text: 'Runs of the command: 2, the last with false' },
    { expect: 'done' },
  ],
}
