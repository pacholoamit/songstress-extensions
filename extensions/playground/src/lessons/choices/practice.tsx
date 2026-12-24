// The live part: a segmented control, a select and a menu, as the knobs set
// them. Each one's handler meets its own row.

import { Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { type Chosen, Example } from './example'

const ROW: Record<Chosen, number> = { period: 0, order: 1, menu: 2 }

export function Practice({ meet }: PracticeProps) {
  const [empty, setEmpty] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const first = empty ? undefined : 'most played'

  const knobs = (
    <>
      <Switch label="Nothing chosen" value={empty} onChange={setEmpty} />
      <Switch label="Disabled" value={disabled} onChange={setDisabled} />
    </>
  )
  return (
    <TryIt knobs={knobs} line={propsLine('Select', { label: 'Order', value: first, placeholder: empty ? 'Choose an order' : undefined, disabled })}>
      <Example key={first ?? 'none'} first={first} disabled={disabled} onChoose={(which) => meet(ROW[which])} />
    </TryIt>
  )
}
