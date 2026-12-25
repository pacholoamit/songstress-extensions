import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'mount',
  track: 'shipping',
  title: 'Mounting in tests',
  covers: [
    'mount',
    ...['mount', 'render', 'press', 'setStored', 'reconnect'].map((member) => `testing:MockHost.${member}`),
    ...['tree', 'drawn', 'renders', 'error', 'press', 'change', 'submit', 'draw', 'pointer', 'subscribe', 'until', 'rerender', 'unmount'].map((member) => `testing:Mounted.${member}`),
  ],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`mount` mounts a component as an app does; `host.mount` what your entry registered, `host.render` draws it once. `press`, `change` and `submit` find a part by key, label or title, and answer the app’s next action.',
    '`drawn` is what the app shows, `tree` why it shows none, `renders` how often it drew, `error` what a render threw. `until` waits for what it shows, `subscribe` tells each change; `rerender` draws again, `unmount` ends it. `host.setStored` writes as server code would, `host.reconnect` as an app coming back. `draw` and `pointer` drive a canvas.',
  ],
  do: [{ text: 'Press "Add one" three times.' }, { text: 'Copy the command that runs its test.' }],
  code: [
    { tab: 'Test', file: 'counter.test.tsx' },
    { tab: 'Component', file: 'counter.tsx' },
  ],
  docs: [
    { title: 'Mount a component', path: '/docs/develop/testing#mount-a-component' },
    { title: 'Test it', path: '/docs/develop/state#test-it' },
  ],
  test: [
    { wait: 'Counted', seconds: 10 },
    { press: 'Add one' },
    { press: 'Add one' },
    { press: 'Add one' },
    { press: 'Copy the test’s command' },
    { expect: 'done' },
  ],
}
