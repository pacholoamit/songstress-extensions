import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'glyphs',
  track: 'components',
  title: 'Icons and badges',
  covers: ['Glyph', 'Badge', 'ICON_NAMES', 'isKnownIcon', 'SIZES'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    '`Glyph` draws an icon from Songstress\'s own set, by its name: one of the 52 in `ICON_NAMES`, in one of three `SIZES` and a tone. Each app draws it with a glyph of its own, so it looks at home everywhere.',
    '`isKnownIcon` tells you whether a name is one, before you use it. `Badge` is a short word in a pill, cut at 40 characters.',
  ],
  do: [{ text: 'Search the icons.' }, { text: 'Press one to copy its name.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Icons in the docs', path: '/docs/develop/components/content#glyph' },
    { title: 'Badges in the docs', path: '/docs/develop/components/content#badge' },
  ],
  test: [{ type: 'Find an icon', text: 'heart' }, { press: 'heart' }, { expect: 'done' }],
}
