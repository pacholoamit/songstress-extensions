import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'versions',
  track: 'shipping',
  title: 'Versions',
  covers: ['parseVersion', 'parseRange', 'satisfiesRange', 'compareVersions', 'API_VERSION', 'manifest:engines'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Three numbers are in play: `manifestVersion`, the manifest’s format; `version`, your extension’s own; and `engines.songstress`, the API versions your code runs on. The API’s version is the SDK’s, `API_VERSION`.',
    'The server and each app hold your range to their own version: a server it leaves out runs nothing of the extension, an app none of its client code, and each says what needs an update. `songstress check` warns of a field, a call or a limit newer than your range.',
    'Write ranges below, and see which hosts run them.',
  ],
  do: [{ text: 'Write a range this server runs.' }, { text: 'Write a range it refuses.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Versions and compatibility', path: '/docs/develop/versions' },
    { title: 'The server and the app', path: '/docs/develop/versions#the-server-and-the-app' },
    { title: 'When to raise it', path: '/docs/develop/versions#when-to-raise-it' },
  ],
  test: [
    { type: 'API range', text: '^0.1.4' },
    { expect: 'text', text: 'It takes hosts from 0.1.4 up to, not including, 0.2.0.' },
    { type: 'API range', text: '^0.2.0' },
    { expect: 'done' },
  ],
}
