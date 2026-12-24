import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'routes',
  track: 'server',
  title: 'Routes',
  covers: ['routes.register', 'contributes:routes', 'permission:routes'],
  needs: ['routes'],
  since: '0.1.11',
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'A route answers your own programs with JSON. Declare its `id`, `method` and `path`, where a `:name` part is read from `request.params`, and give it a handler with `routes.register`.',
    'Songstress serves it under `/api/songstress/extensions/v1/routes/`, then your id and the path, only to a member signed in to the server: `request.userId` is the member the session names. A handler has 15 seconds; a body is 256 KiB at most, an answer 512 KiB.',
  ],
  do: [{ text: 'Copy the command with your name in it.' }, { text: 'Run it in a terminal, signed in to your server.' }],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Routes', path: '/docs/develop/jobs-and-routes#routes' },
    { title: 'The command line', path: '/docs/develop/cli' },
  ],
  test: [
    { type: 'Your name', text: 'Ana' },
    { press: 'Copy the command' },
    { api: 'GET', path: '/hello/Ana', has: 'Ana' },
    { expect: 'text', text: 'last as hello, Ana' },
    { expect: 'done' },
  ],
}
