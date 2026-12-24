import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'dev-pack',
  track: 'shipping',
  title: 'Build and release',
  covers: ['cli:build', 'cli:pack', 'cli:dev', 'cli:--out', 'cli:--server', 'cli:--email', 'cli:SONGSTRESS_SERVER', 'cli:SONGSTRESS_EMAIL', 'cli:SONGSTRESS_PASSWORD', 'cli:SONGSTRESS_TOKEN'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`songstress build` makes each entry one script under `dist/`, with everything it imports inside. `songstress pack` builds, then writes `<id>-<version>.songstress`: the manifest, the files it names and the documents beside it, the same byte for byte wherever it is made.',
    '`songstress dev` pushes it to your own server for you alone, again on every save. A tag releases it: `v<version>` in a repository of one, `<id>@<version>` in one of several.',
    'Pick a step, a version and a layout.',
  ],
  do: [{ text: 'Open each of the four steps.' }, { text: 'Copy the commands of a release.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'The command line', path: '/docs/develop/cli#songstress' },
    { title: 'A release', path: '/docs/develop/publish#a-release' },
  ],
  test: [
    { choose: 'Step', option: 'Pack' },
    { choose: 'Step', option: 'Dev' },
    { choose: 'Step', option: 'Release' },
    { type: 'Version', text: '1.0.0' },
    { expect: 'text', text: 'git tag v1.0.0' },
    { press: 'Copy the commands' },
    { expect: 'done' },
  ],
}
