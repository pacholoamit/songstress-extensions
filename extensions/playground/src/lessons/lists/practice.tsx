// The live part: the stations as a list, searched and shown five at a time,
// with a knob that sorts them. Sorting shows what `key` is for: each row keeps
// its own switch as the rows move. A press meets the first row, a search the
// second, more rows the third.

import { Segmented, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, STATIONS } from './example'

type Order = 'added' | 'name'
const ORDERS: { value: Order; title: string }[] = [
  { value: 'added', title: 'As added' },
  { value: 'name', title: 'A to Z' },
]

export function Practice({ meet }: PracticeProps) {
  const [order, setOrder] = useState<Order>('added')
  const [pressed, setPressed] = useState(STATIONS[0] ?? '')
  const knobs = <Segmented label="Order" value={order} options={ORDERS} onChange={(value) => setOrder(value as Order)} />
  return (
    <TryIt knobs={knobs} line={propsLine('ListItem', { key: pressed, id: pressed, title: pressed })}>
      <Example
        order={order}
        onPress={(name) => (setPressed(name), meet(0))}
        onSearch={(words) => (words.trim() ? meet(1) : undefined)}
        onMore={() => meet(2)}
      />
    </TryIt>
  )
}
