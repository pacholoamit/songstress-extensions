import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'welcome',
  track: 'start',
  title: 'Extensions',
  covers: ['songstress', 'manifest:$schema', 'manifest:manifestVersion', 'manifest:contributes'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'An extension is a folder with a manifest, `songstress.json`, and code. The manifest declares what the extension adds and what it may do. The code attaches to what was declared, by the same ids.',
    'Code runs in two places: the server entry on your Songstress server, the client entry in each app, beside the page. Each entry imports `songstress` and reaches Songstress only through it.',
    'Playground is an extension too. Below are three parts of its own manifest, read from the file itself.',
  ],
  do: [{ text: 'Open each of the three parts.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Build an extension', path: '/docs/develop' },
    { title: 'The manifest', path: '/docs/develop/manifest' },
  ],
  test: [{ choose: 'Part of the manifest', option: 'Where code runs' }, { choose: 'Part of the manifest', option: 'What it adds' }, { expect: 'done' }],
}
