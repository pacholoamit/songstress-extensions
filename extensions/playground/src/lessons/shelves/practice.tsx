// The live part: the shelf of mixes, with knobs for how many cards it holds
// and whether their titles run long. A card's press meets the first row, an
// option of a card's menu the second.

import { Slider, Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, MIXES } from './example'

export function Practice({ meet }: PracticeProps) {
  const [count, setCount] = useState(5)
  const [long, setLong] = useState(false)
  const [opened, setOpened] = useState(MIXES[0] ?? '')
  const knobs = [
    <Slider key="count" label="Cards" value={count} minimum={1} maximum={MIXES.length} step={1} onChange={(value) => setCount(Math.round(value))} />,
    <Switch key="long" label="Long titles" value={long} onChange={setLong} />,
  ]
  return (
    <TryIt knobs={knobs} line={propsLine('MediaCard', { id: opened, title: opened })}>
      <Example count={count} long={long} onOpen={(mix) => (setOpened(mix), meet(0))} onHide={() => meet(1)} />
    </TryIt>
  )
}
