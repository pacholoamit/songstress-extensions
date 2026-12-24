import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'mock-host',
  track: 'shipping',
  title: 'The mock host',
  covers: [
    'createMockHost',
    ...['run', 'calls', 'requests', 'emit', 'registered', 'provider', 'setSetting', 'setGranted', 'remove'].map((member) => `testing:MockHost.${member}`),
  ],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`createMockHost` stands in for Songstress in a test. Given your manifest it refuses what Songstress would; `settings`, `fetch` and `answers` say what it answers. Import your entry after making it, so your code registers on it.',
    '`run` runs a command, `emit` fires a hook, and `registered` and `provider` hand you what your code registered. `calls` and `requests` show what it asked for; `remove` takes the host away.',
    '`setSetting` saves a setting as Settings does. `setGranted` changes what the admin allowed: import your entry again after it.',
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
