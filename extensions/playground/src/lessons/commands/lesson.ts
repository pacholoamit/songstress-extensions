import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'commands',
  track: 'server',
  title: 'Commands',
  covers: ['commands.register', 'commands.execute', 'contributes:commands', 'command:id', 'command:title', 'command:run', 'action:invoke'],
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'A command is declared in the manifest, with an `id`, a `title` and `run`: the entry that holds it. Code gives it a handler with `commands.register`. Menus, buttons and forms run it by id.',
    'Client code runs one with `commands.execute`, and gets back the `value` the handler left. When a person’s press runs it, the app carries out the `action` it left instead.',
    'The handler is told who ran it and how: `userId` and `source`. Register an id twice, and the newer handler answers; the log says so once.',
  ],
  do: [{ text: 'Add the two numbers from code.' }, { text: 'Add them again by the button’s action.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Commands', path: '/docs/develop/commands' },
    { title: 'Actions', path: '/docs/develop/interface#actions' },
  ],
  test: [
    { change: 'First number', to: 5 },
    { press: 'Add from code' },
    { expect: 'text', text: 'Code got the value 9' },
    { press: 'Add by an action' },
    { expect: 'text', text: 'Last run: 9, source "action"' },
    { expect: 'done' },
  ],
}
