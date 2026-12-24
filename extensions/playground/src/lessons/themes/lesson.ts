import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'themes',
  track: 'themes',
  title: 'Themes',
  covers: [
    'THEME_APPEARANCES',
    'THEME_FILE_SCHEMA',
    'THEME_FILE_SCHEMA_ID',
    'MAX_THEME_FILE_BYTES',
    'parseThemeFile',
    'normalizeLook',
    'contributes:themes',
    'hooks.onAppearanceChange',
  ],
  since: '0.1.3',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A theme is colours, and runs no code. Declare it under `themes` with an `id`, a `label` and its `appearance`: `dark`, `light` or `both`. Its looks sit in the manifest, or in a theme file its `path` names, 16 KiB at most.',
    'Each member picks a theme in Settings ▸ Appearance, a look for dark and one for light. Top-level client code hears the look on any page with `onAppearanceChange`. `parseThemeFile` reads a theme file as the server does; `normalizeLook` puts a look in its one form.',
  ],
  do: [
    { text: 'Pick Playground in Settings ▸ Appearance.' },
    { text: 'Then pick your own look again.' },
  ],
  code: [
    { tab: 'playground.json', file: 'playground.json' },
    { tab: 'client.ts', file: 'client.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'The file', file: 'file.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'Themes', path: '/docs/develop/themes' }],
  test: [
    { expect: 'text', text: 'Waiting for a change of look' },
    { app: 'pick playground theme' },
    { expect: 'text', text: 'Showing Playground, dark' },
    { app: 'pick own theme' },
    { expect: 'done' },
  ],
}
