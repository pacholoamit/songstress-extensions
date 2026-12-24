import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'permissions',
  track: 'start',
  title: 'Permissions',
  covers: ['API_PERMISSIONS', 'PERMISSIONS', 'HOOK_PERMISSIONS', 'manifest:permissions', 'host.permissions'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Nothing is allowed until a person allows it. The manifest asks for each permission with a reason in plain words. The admin allows them for the server, and each member says yes to what concerns their own listening.',
    'A call whose permission the manifest does not ask for fails with `permission-denied`. `songstress check` names it before that: `PERMISSION_REQUIRED`, or `PERMISSION_UNUSED` for one asked for and never used.',
    '`host.permissions()` answers where each stands: `granted`, `ask-member` or `ask-admin`. Type a call below and press it to see who allows it.',
  ],
  do: [{ text: 'Find a call that needs nothing.' }, { text: 'Find a call the admin allows.' }, { text: 'Find a call each member allows.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Where each stands', file: 'stands.tsx' },
  ],
  docs: [
    { title: 'Permissions', path: '/docs/develop/permissions' },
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
