import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'test-server',
  track: 'shipping',
  title: 'Testing the server',
  covers: ['runJob', 'request', 'upload', 'files', 'surface', 'posts', 'navigated', 'started', 'library', 'player'].map((member) => `testing:MockHost.${member}`),
  since: '0.1.11',
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'Server parts are tested on a mock server given your manifest. `runJob` makes one run of a job and says what it told Activity and whether it asked to run again; `started` lists what your code started. `request` calls a route as a signed-in member.',
    'What your code showed is kept: `surface` (context, status, badges), `posts`, `navigated`. `upload` hands a command files as an app does, and `files` lists what was kept. `library` and `player` are what reads answer and asks change.',
  ],
  do: [{ text: 'Copy the command for the job’s test.' }, { text: 'Copy the command for the route’s test.' }],
  code: [{ tab: 'Test', file: 'server.test.ts' }],
  docs: [{ title: 'Testing', path: '/docs/develop/testing' }],
  test: [
    { press: 'Copy the test’s command' },
    { choose: 'Part', option: 'A route' },
    { expect: 'text', text: 'It answers the route to the member the session names.' },
    { press: 'Copy the test’s command' },
    { expect: 'done' },
  ],
}
