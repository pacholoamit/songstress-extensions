import type { LessonMeta } from '../../kit/types'

// The starter, create-songstress-extension, is its own package: the SDK
// records none of it, so this lesson covers nothing the coverage test names.
// It teaches the starter's nine templates, its two layouts, its options
// (--yes, --template, --layout, --id) and the tags each layout releases by.
export const lesson: LessonMeta = {
  id: 'create',
  track: 'start',
  title: 'The starter',
  covers: [],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`npm create songstress-extension` writes an extension that works: a manifest that passes `songstress check`, typed code with a test beside each part, and workflows that check every push and release every tag.',
    'A template is what it starts with, from code on the server to a theme with no code. A repository holds one extension, released by tags `v<version>`, or several, each in a folder named by its id and released by tags `<id>@<version>`.',
    'Every question has an option, and `--yes` takes the rest from their defaults.',
  ],
  do: [{ text: 'Choose a template.' }, { text: 'Put in an id of your own.' }, { text: 'Copy the command.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Your first extension', path: '/docs/develop/quickstart' },
    { title: 'The command line', path: '/docs/develop/cli#create-songstress-extension' },
  ],
  test: [
    { choose: 'Template', option: 'provider' },
    { type: 'Your id', text: 'ana.night-radio' },
    { expect: 'text', text: '--id ana.night-radio' },
    { press: 'Copy the command' },
    { expect: 'done' },
  ],
}
