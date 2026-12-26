import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'permissions',
  track: 'start',
  title: 'Permissions',
  covers: ['API_PERMISSIONS', 'PERMISSIONS', 'HOOK_PERMISSIONS', 'manifest:permissions', 'host.permissions', 'to:extension'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Nothing is allowed until a person allows it. The manifest asks for each, with a plain reason. The admin allows them for the server; each member says yes to their own listening, library and player.',
    'A call whose permission the manifest lacks fails with `permission-denied`; `songstress check` says so first (`PERMISSION_REQUIRED`, or `PERMISSION_UNUSED` for one never used). A yes holds when an update changes a reason; members see both.',
    '`host.permissions()` answers where each stands: `granted`, `ask-member` or `ask-admin`. For `ask-member`, `{ extension: \'privacy\' }` opens where they say yes.',
  ],
  do: [{ text: 'Find a call that needs nothing.' }, { text: 'Find a call the admin allows.' }, { text: 'Find a call each member allows.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Where each stands', file: 'stands.tsx' },
  ],
  docs: [
    { title: 'Permissions', path: '/docs/develop/permissions' },
    { title: 'Where a permission stands', path: '/docs/develop/permissions#where-a-permission-stands' },
    { title: 'Every call and its permission', path: '/docs/develop/api#every-call-and-its-permission' },
  ],
  test: [
    { type: 'A call', text: 'host.info' },
    { press: 'host.info' },
    { type: 'A call', text: 'library.listSongs' },
    { press: 'library.listSongs' },
    { type: 'A call', text: 'listening.history' },
    { press: 'listening.history' },
    { expect: 'done' },
  ],
}
