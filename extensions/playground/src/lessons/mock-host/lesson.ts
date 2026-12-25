import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'mock-host',
  track: 'shipping',
  title: 'The mock host',
  covers: [
    'createMockHost',
    ...['run', 'calls', 'requests', 'emit', 'registered', 'provider', 'setSetting', 'setGranted', 'remove'].map((member) => `testing:MockHost.${member}`),
    ...['side', 'manifest', 'settings', 'fetch', 'library', 'player', 'answers', 'hosts', 'granted', 'versions'].map((option) => `testing:MockHostOptions.${option}`),
  ],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`createMockHost` stands in for Songstress in a test: given your `manifest`, it refuses what Songstress would. `settings`, `fetch`, `library`, `player` and `answers` say what it answers; `hosts`, `granted` and `admins`, what the admin decided; `versions`, how old it is. Import your entry after making it.',
    '`run` runs a command, `emit` fires a hook; `registered` and `provider` hand you what your code registered, `calls` and `requests` what it asked for.',
    '`setSetting` saves a setting, `setGranted` changes what is allowed (import your entry again), and `remove` takes the host away.',
  ],
  do: [{ text: 'Run the command with a name.' }, { text: 'Copy the command that runs its test.' }],
  code: [
    { tab: 'Test', file: 'greet.test.ts' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
  ],
  docs: [{ title: 'Testing', path: '/docs/develop/testing' }],
  test: [
    { type: 'A name', text: 'Ana' },
    { expect: 'text', text: 'the test expects "Good evening, Ana"' },
    { press: 'Run the command' },
    { expect: 'text', text: 'It answered "' },
    { press: 'Copy the test’s command' },
    { expect: 'done' },
  ],
}
