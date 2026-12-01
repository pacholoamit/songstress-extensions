// The live part: the icons, searched, each copied by a press, with knobs for
// the glyphs' size and tone (from the SDK's SIZES and TONES). Searching meets
// the first row, a copy the second. A copy answers the copy itself, so the
// app copies the name even when that press finishes the lesson.

import type { Size, Tone } from 'songstress'
import { Segmented, Select, SIZES, TONES, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const options = (values: readonly string[]) => values.map((value) => ({ value, title: value }))

export function Practice({ meet }: PracticeProps) {
  const [size, setSize] = useState<Size>('medium')
  const [tone, setTone] = useState<Tone>('default')
  const [last, setLast] = useState('heart')
  const knobs = [
    <Segmented key="size" label="Size" value={size} options={options(SIZES)} onChange={(value) => setSize(value as Size)} />,
    <Select key="tone" label="Tone" value={tone} options={options(TONES)} onChange={(value) => setTone(value as Tone)} />,
  ]
  return (
    <TryIt knobs={knobs} line={propsLine('Glyph', { name: last, size, tone })}>
      <Example
        size={size}
        tone={tone}
        onSearch={(words) => (words.trim() ? meet(0) : undefined)}
        onCopy={(name) => {
          setLast(name)
          meet(1)
        }}
      />
    </TryIt>
  )
}
