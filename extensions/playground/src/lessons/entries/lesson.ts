import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'entries',
  track: 'start',
  title: 'Entries',
  covers: ['API_VERSION', 'UI_VERSION', 'host.info', 'CLIENT_HOOKS', 'SERVER_HOOKS', 'manifest:entry', 'manifest:hooks', 'manifest:platforms'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'The manifest’s `entry` names the code. `entry.server` runs on your Songstress server, for every member and every app. Two calls at once may run in two copies of it, each with its own variables: keep what must last in `storage`. `entry.client` runs inside each app that runs extension code, for the member signed in there.',
    'An entry hears only the hooks its side lists, under `hooks.server` or `hooks.client`. `platforms` says which apps the extension is made for.',
    'In client code, `host.info()` tells you about the app you are in.',
  ],
  do: [{ text: 'Ask this app what it is.' }, { text: 'Open this lesson in another app.', optional: true }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Where each part works', path: '/docs/develop#where-each-part-works' },
    { title: 'Code in the manifest', path: '/docs/develop/manifest#code' },
  ],
  test: [{ press: 'Ask this app' }, { expect: 'text', text: 'API of this host' }, { expect: 'done' }],
}
