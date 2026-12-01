// The live part: the words, with a knob for each of Text's props. The tones
// come from the SDK's own list (TONES). Each row is met by the value it asks
// for: the code style, a third tone, two lines.

import type { Tone } from 'songstress'
import { Select, Slider, TONES, useEffect, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Style } from './example'

const STYLES: readonly Style[] = ['title', 'heading', 'body', 'caption', 'label', 'code']
const SAID = ['', 'One', 'Two', 'Three'] as const

const options = (values: readonly string[]) => values.map((value) => ({ value, title: value }))

export function Practice({ meet, note }: PracticeProps) {
  const [style, setStyle] = useState<Style>('body')
  const [tone, setTone] = useState<Tone>('default')
  const [lines, setLines] = useState(0)
  const [tones, setTones] = useState<readonly Tone[]>(['default'])
  useEffect(() => {
    if (tones.length > 1) note(1, `${SAID[Math.min(tones.length, 3)]} of three tones tried`)
  }, [tones.length])

  const pickTone = (value: string) => {
    const now = tones.includes(value as Tone) ? tones : [...tones, value as Tone]
    setTone(value as Tone)
    setTones(now)
    return now.length >= 3 ? meet(1) : undefined
  }
  const knobs = [
    <Select key="style" label="Style" value={style} options={options(STYLES)} onChange={(value) => (setStyle(value as Style), value === 'code' ? meet(0) : undefined)} />,
    <Select key="tone" label="Tone" value={tone} options={options(TONES)} onChange={pickTone} />,
    <Slider key="lines" label="Lines" value={lines} minimum={0} maximum={6} step={1} onChange={(value) => (setLines(Math.round(value)), Math.round(value) === 2 ? meet(2) : undefined)} />,
  ]
  const cut = lines > 0 ? lines : undefined
  return (
    <TryIt knobs={knobs} line={propsLine('Text', { style, tone, lines: cut })}>
      <Example style={style} tone={tone} lines={cut} />
    </TryIt>
  )
}
