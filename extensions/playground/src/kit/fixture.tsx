// Three lessons over two tracks, for the kit's own tests: they stand in for
// src/lessons/index.ts and src/lessons/course.ts (vi.mock) so the pager, the
// contents, the search and the hero are tried on a course of known shape.

import { Button } from 'songstress/ui'
import type { Lesson, PracticeProps } from './types'

const EVERYWHERE = { web: true, mac: true, phone: true, store: false }

function Practice({ meet }: PracticeProps) {
  return <Button title="Do the first row" onPress={() => meet(0)} />
}

const base = {
  runs: EVERYWHERE,
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'Build an extension', path: '/docs/develop' as const }],
  test: [],
  Practice,
}

export const FIXTURE: readonly Lesson[] = [
  {
    ...base,
    id: 'welcome',
    track: 'start',
    title: 'Extensions',
    covers: ['songstress'],
    explain: ['The first paragraph.', 'The second paragraph.'],
    do: [{ text: 'Do the first row.' }, { text: 'Look again later.', optional: true }],
    sources: { 'example.tsx': 'import { Text } from "songstress/ui"\n\n// #region example\n  const greeting = <Text>Hello</Text>\n// #endregion\n' },
  },
  {
    ...base,
    id: 'create',
    track: 'start',
    title: 'A project',
    covers: ['create-songstress-extension'],
    explain: ['One paragraph.'],
    do: [{ text: 'Do the first row.' }],
    code: [
      { tab: 'Component', file: 'example.tsx' },
      { tab: 'songstress.json', file: 'piece.json' },
    ],
    sources: { 'example.tsx': null, 'piece.json': '{\n  "contributes": {}\n}\n' },
  },
  {
    ...base,
    id: 'jsx',
    track: 'components',
    title: 'Components and JSX',
    covers: ['jsx', 'jsxs'],
    runs: { web: true, mac: true, phone: false, store: false },
    explain: ['One paragraph.'],
    do: [{ text: 'Do the first row.' }],
    sources: { 'example.tsx': null },
  },
]
