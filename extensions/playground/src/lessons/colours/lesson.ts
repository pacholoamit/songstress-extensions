import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'colours',
  track: 'themes',
  title: 'Colours',
  covers: ['THEME_TOKENS', 'ThemeToken', 'TRANSLUCENT_TOKENS', 'MAX_COLOR_LENGTH', 'parseColor', 'normalizeColor'],
  since: '0.1.3',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A theme sets the apps’ colour roles, the tokens (`THEME_TOKENS` in `songstress/theme`): `background`, `surface`, `text`, `accent` and the rest. A look may set each one; what it leaves out is grown from the colours it names.',
    'A colour is hex, `rgb()` or `hsl()`, as CSS writes them, 64 characters at most. `parseColor` reads one as the apps do, and `normalizeColor` answers its one form, `#rrggbb`. Only `border` and `surface.hover` may be translucent. The logo, Wrapped and shared pages keep Songstress’s own look.',
  ],
  do: [{ text: 'Write a colour in each of three forms.' }, { text: 'Write one a theme refuses.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'Colours', path: '/docs/develop/themes#colours' }],
  test: [
    { type: 'A colour', text: '#3DD6C6' },
    { submit: 'A colour' },
    { expect: 'text', text: 'Read as #3dd6c6' },
    { type: 'A colour', text: 'rgb(61 214 198)' },
    { submit: 'A colour' },
    { type: 'A colour', text: 'hsl(174, 66%, 54%)' },
    { submit: 'A colour' },
    { type: 'A colour', text: 'rgb(61 214 198 / 50%)' },
    { submit: 'A colour' },
    { expect: 'text', text: 'Refused: accent may not be translucent' },
    { expect: 'done' },
  ],
}
