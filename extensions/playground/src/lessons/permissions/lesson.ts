import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'permissions',
  track: 'start',
  title: 'Permissions',
  // SEAM G1 (API 0.1.17): when the SDK is 0.1.17, add 'host.permissions' here;
  // kit/grants.ts then answers it, and "What Playground asks for" shows where each stands.
  covers: ['API_PERMISSIONS', 'PERMISSIONS', 'HOOK_PERMISSIONS', 'manifest:permissions'],
  runs: { web: true, mac: true, phone: true, store: false },
  explain: [
    'Nothing is allowed until a person allows it. The manifest asks for each permission with a reason in plain words. The admin allows them for the server, and each member says yes to what concerns their own listening.',
    'A call whose permission the manifest does not ask for fails with `permission-denied`. `songstress check` names it before that: `PERMISSION_REQUIRED`, or `PERMISSION_UNUSED` for one asked for and never used.',
    'Type a call below, and press it to see who allows it.',
  ],
  do: [{ text: 'Find a call that needs nothing.' }, { text: 'Find a call the admin allows.' }, { text: 'Find a call each member allows.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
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
