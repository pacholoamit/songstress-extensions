import type { LessonMeta } from '../../kit/types'

const hooks = (...names: string[]) => names.flatMap((name) => [`hooks.${name}`, `hook:${name}`])

export const lesson: LessonMeta = {
  id: 'lifecycle',
  track: 'server',
  title: 'Lifecycle',
  covers: [...hooks('onInstall', 'onUpdate', 'onEnable', 'onDisable', 'onUninstall'), 'testing:MockHost.disable'],
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'Five hooks tell your server code about the extension itself, with no permission: `onInstall`, `onUpdate` (with the version before), `onEnable`, `onDisable` and `onUninstall`. Each is told once, when your code runs.',
    'There is no start-up: Songstress starts your code when something it declared is called for, so register everything at the top level, every time. An update that takes nothing back lets a call under way finish. `onDisable` and `onUninstall` are told before the code stops, with ten seconds at most; then an uninstall takes the store, settings and secrets.',
  ],
  do: [
    { text: 'Ask the server what it was told.' },
    { text: 'As an admin, switch Playground off and on.', optional: true },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Test', file: 'lifecycle.test.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Hooks', path: '/docs/develop/hooks' },
    { title: 'When your extension changes', path: '/docs/develop/api#when-your-extension-changes' },
  ],
  test: [{ press: 'Ask the server what it was told' }, { expect: 'text', text: 'Told to Playground' }, { expect: 'done' }],
}
