import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'offline',
  track: 'state',
  title: 'Offline',
  covers: ['useConfirmed', 'testing:MockHost.offline'],
  needs: ['storage'],
  since: '0.1.18',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'With your server out of reach, a stored store still shows the device’s last copy. A change shows at once, waits on the device, and is sent when the connection is back. A page the server draws keeps its last answer.',
    '`useConfirmed(store)` is false while a change waits. Outside a component, `persist.hasConfirmed()` says the same, and `persist.onConfirm` hears it land. `useStored` has none of them; `ifRevision` and `storage.keys` need the server.',
    'No lesson takes your server away. In a test, `host.offline()` does, and `host.reconnect()` brings it back.',
  ],
  do: [
    { text: 'Write a line and press Return.' },
    { text: 'Copy the command that runs its test.' },
    { text: 'Write one with your network off, then turn it on.', optional: true },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Test', file: 'offline.test.tsx' },
  ],
  docs: [
    { title: 'Offline', path: '/docs/develop/state#offline' },
    { title: 'Test it', path: '/docs/develop/state#test-it' },
  ],
  test: [
    { wait: 'Nothing kept yet', seconds: 10 },
    { type: 'A line to keep', text: 'Hello from the test' },
    { submit: 'A line to keep' },
    { expect: 'text', text: 'Kept: Hello from the test' },
    { expect: 'text', text: 'Saved on your server' },
    { press: 'Copy the test’s command' },
    { expect: 'done' },
  ],
}
