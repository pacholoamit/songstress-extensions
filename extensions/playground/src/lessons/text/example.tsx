// #region example
import type { TextBlock, Tone } from 'songstress'
import { ProseText, Stack, Text } from 'songstress/ui'

export type Style = NonNullable<TextBlock['style']>

const WORDS = 'Songstress draws these words in its own type, at the size ' +
  'each app reads best. Given a number of lines, it shows that many and ' +
  'ends the last where the room ends. Given none, it shows every word.'

const PROSE = [
  '### Prose, in the manifest\'s format',
  'A paragraph with **bold**, *emphasis*, `code` and ' +
    '[a link](https://songstress.app/docs/develop).',
  '- A list is one line a block,',
  '- each starting with a dash.',
]

export function Example({ style, tone, lines }: {
  style: Style
  tone: Tone
  lines?: number
}) {
  return (
    <Stack gap="medium">
      <Text style={style} tone={tone} lines={lines}>{WORDS}</Text>
      <ProseText blocks={PROSE} />
    </Stack>
  )
}
// #endregion
