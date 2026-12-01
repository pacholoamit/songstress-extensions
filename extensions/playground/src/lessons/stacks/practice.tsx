// The live part: the stack, and a knob for each of its props, made from the
// SDK's own lists of steps (SPACES, ALIGNS, JUSTIFIES, WIDTHS). Changing the
// gap, the align and the justify meets the row.

import type { Space, Width } from 'songstress'
import { ALIGNS, JUSTIFIES, Segmented, Select, SPACES, Switch, useEffect, useState, WIDTHS } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { type Align, Example, type Justify } from './example'

const COUNTED = ['gap', 'align', 'justify'] as const
const SAID = ['', 'One', 'Two', 'All three'] as const

const options = (values: readonly string[]) => values.map((value) => ({ value, title: value }))

export function Practice({ meet, note }: PracticeProps) {
  const [gap, setGap] = useState<Space>('medium')
  const [align, setAlign] = useState<Align>('start')
  const [justify, setJustify] = useState<Justify>('start')
  const [wrap, setWrap] = useState(true)
  const [width, setWidth] = useState<Width>('hug')
  const [changed, setChanged] = useState<readonly string[]>([])
  useEffect(() => {
    if (changed.length > 0) note(0, `${SAID[changed.length]} of three changed`)
  }, [changed.length])

  const change = (prop: (typeof COUNTED)[number]) => {
    const now = changed.includes(prop) ? changed : [...changed, prop]
    setChanged(now)
    return now.length === COUNTED.length ? meet(0) : undefined
  }
  const knobs = [
    <Select key="gap" label="Gap" value={gap} options={options(SPACES)} onChange={(value) => (setGap(value as Space), change('gap'))} />,
    <Segmented key="align" label="Align" value={align} options={options(ALIGNS)} onChange={(value) => (setAlign(value as Align), change('align'))} />,
    <Segmented key="justify" label="Justify" value={justify} options={options(JUSTIFIES)} onChange={(value) => (setJustify(value as Justify), change('justify'))} />,
    <Switch key="wrap" label="Wrap" value={wrap} onChange={setWrap} />,
    <Segmented key="width" label="Button width" value={width} options={options(WIDTHS)} onChange={(value) => setWidth(value as Width)} />,
  ]
  return (
    <TryIt knobs={knobs} line={propsLine('HStack', { gap, align, justify })}>
      <Example gap={gap} align={align} justify={justify} wrap={wrap} width={width} />
    </TryIt>
  )
}
