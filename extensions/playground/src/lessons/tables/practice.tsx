// The live part: the table, with knobs for how many of its columns show and
// whether it has rows. A phone draws each row as a settings row, its first
// cell the label and its last the value, so fewer columns show what a phone
// keeps. A row's press meets the first row of "Do this", an empty table the
// second.

import { Slider, Switch, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  const [columns, setColumns] = useState(5)
  const [empty, setEmpty] = useState(false)
  const knobs = [
    <Slider key="columns" label="Columns" value={columns} minimum={2} maximum={5} step={1} onChange={(value) => setColumns(Math.round(value))} />,
    <Switch key="empty" label="Empty" value={empty} onChange={(value) => (setEmpty(value), value ? meet(1) : undefined)} />,
  ]
  return (
    <TryIt knobs={knobs}>
      <Example columns={columns} empty={empty} onPress={() => meet(0)} />
    </TryIt>
  )
}
