import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'handlers',
  track: 'controls',
  title: 'Handlers',
  covers: ['withValue', 'action:invoke'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A handler is a function or an action. A function, in client code, is called with the value the person chose and may answer an action, a toast say. An action is data, so it works in a server page too.',
    "An `invoke` action runs a command with the value joined into its input as `input.value`: `withValue` shows what the app sends. The command may answer an action of its own. Events are handled in the order the person made them.",
  ],
  do: [{ text: 'Flip the switch wired to a function.' }, { text: 'Flip the switch wired to an action.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Manifest', file: 'piece.json' },
  ],
  docs: [
    { title: 'Handlers', path: '/docs/develop/state#handlers' },
    { title: 'Actions', path: '/docs/develop/interface#actions' },
  ],
  test: [
    { change: 'Bright, by a function', to: true },
    { expect: 'text', text: 'The function got true' },
    { change: 'Loud, by an action', to: true },
    { expect: 'text', text: 'The command got {"knob":"loud","value":true}' },
    { expect: 'done' },
  ],
}
