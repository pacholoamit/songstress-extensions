import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'admins',
  track: 'server',
  title: 'Admin commands',
  covers: ['command:admin', 'command:description', 'command:icon', 'testing:MockHostOptions.admins'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.18',
  explain: [
    'Any member who has your extension may run any of its commands: an app asks the server, and so can anyone signed in. A condition such as `when: "admin"` hides a button and refuses nothing.',
    '`"admin": true` in the manifest holds a command to the server’s admins, whatever names it. Everyone else finds it in no menu, `commands.execute` fails with `permission-denied`, and the handler hears nothing.',
    'The buttons under your settings are each member’s too: mark those that are the admin’s business, a connection test or a cache to clear.',
  ],
  do: [{ text: 'Run the command any member may.' }, { text: 'Run the one only an admin may.' }],
  code: [
    { tab: 'songstress.json', file: 'piece.json' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Test', file: 'admins.test.ts' },
  ],
  docs: [
    { title: 'Who may run it', path: '/docs/develop/commands#who-may-run-it' },
    { title: 'The settings page', path: '/docs/develop/commands#the-settings-page' },
  ],
  test: [
    { press: 'Run the members’ command' },
    { expect: 'text', text: 'It ran for you, as for any member' },
    { press: 'Run the admins’ command' },
    { expect: 'done' },
  ],
}
