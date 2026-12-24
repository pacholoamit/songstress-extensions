import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'sign-in',
  track: 'settings',
  title: 'Sign-in',
  covers: ['signIn.register', 'contributes:signIn', 'when:signedIn'],
  needs: ['secrets'],
  since: '0.1.7',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Declare `signIn` and Songstress draws the button on your extension’s settings page: scope `server` for one account the admin signs in, `user` for each member’s own. Your server code does the service’s part with `signIn.register`.',
    '`start` answers the service’s page, given `redirectUrl` and a one-time `state`; `finish` is given the address the person came back on, keeps the tokens in `secrets` and answers the account’s name; `signOut` forgets them. Each half has 15 seconds. `signedIn` is a condition, for a `when`.',
  ],
  do: [{ text: 'Sign in to the service (Settings ▸ Extensions ▸ Playground).' }, { text: 'Sign out again there.' }],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'Sign-in', path: '/docs/develop/api#sign-in' }],
  test: [
    { expect: 'text', text: 'Signed out' },
    { app: 'sign in' },
    { expect: 'text', text: 'Signed in' },
    { app: 'sign out' },
    { expect: 'done' },
  ],
}
