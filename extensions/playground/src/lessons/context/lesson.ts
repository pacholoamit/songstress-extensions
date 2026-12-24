import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'context',
  track: 'surfaces',
  title: 'Context and conditions',
  covers: ['ui.context.set', 'contributes:context', 'when:platform', 'when:clientCode', 'when:views', 'when:admin', 'when:playing', 'when:ctx.<key>'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.13',
  explain: [
    'A sidebar entry, a menu item, a panel, a status item and an overlay may say `when`: a condition the app holds it to. It reads `platform`, `clientCode`, `views`, `admin`, `playing`, a `setting.<key>`, and `ctx.<key>`, a context key of the extension’s own.',
    'Declare the key under `context`, then set it with `ui.context.set`: client code sets it in its own app, in memory; the server entry for one member or for every member, kept. Conditions read it at once.',
  ],
  do: [
    { text: 'Write a condition the validator refuses, then one it takes.' },
    { text: 'Show the practice entry, then open it.' },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'keys.ts', file: 'keys.ts' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Status and context', path: '/docs/develop/status-and-context' },
    { title: 'Conditions', path: '/docs/develop/interface#conditions' },
  ],
  test: [
    { type: 'A condition', text: 'ctx.practise' },
    { expect: 'text', text: 'Refused: WHEN_KEY_UNKNOWN' },
    { type: 'A condition', text: "ctx.practice && platform != 'ios'" },
    { expect: 'text', text: 'The validator takes it' },
    { change: 'Show the practice entry', to: true },
    { open: 'sidebar', title: 'Playground practice' },
    { press: 'Back to the lesson' },
    { expect: 'text', text: 'The practice page was drawn for web' },
    { expect: 'done' },
  ],
}
