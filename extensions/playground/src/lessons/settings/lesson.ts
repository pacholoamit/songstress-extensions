import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'settings',
  track: 'settings',
  title: 'Settings',
  covers: [
    'settings.get',
    'settings.onChange',
    'useSetting',
    'contributes:settings',
    'setting:string',
    'setting:number',
    'setting:boolean',
    'setting:select',
    'scope:server',
    'scope:user',
    'scope:device',
    'menu:settings/actions',
    'when:setting.<key>',
  ],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Declare a setting and Songstress draws it on your extension’s settings page: a `string`, `number`, `boolean`, `select` or `secret`, by `section`. Its `scope` says whose it is: the `server`’s, set by the admin; each member’s (`user`); or each `device`’s.',
    '`useSetting` follows one in a component, `settings.get` reads it (server code names the member), and `settings.onChange`, set at the top level of the client entry, hears each change.',
    'Buttons under them are commands (`menus["settings/actions"]`): each member’s, or an admin’s in Manage. A `when` such as `setting.greeting` hides one until it holds.',
  ],
  do: [
    { text: 'Change "Greeting" in Settings ▸ Extensions ▸ Playground.' },
    { text: 'Press "Say my greeting" there, or in Manage as admin.' },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'client.ts', file: 'client.ts' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json', paths: ['contributes.settings'] },
    { tab: 'Their button', file: 'piece.json', paths: ['contributes.commands', 'contributes.menus'] },
  ],
  docs: [
    { title: 'Settings', path: '/docs/develop/commands#settings' },
    { title: 'Conditions', path: '/docs/develop/interface#conditions' },
  ],
  test: [
    { expect: 'text', text: 'Hello' },
    { app: 'change greeting' },
    { expect: 'text', text: 'Heard: greeting changed' },
    { app: 'say greeting' },
    { expect: 'done' },
  ],
}
