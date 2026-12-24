// The live part: the tabs and the collapsible, with knobs for how many tabs
// there are and whether their titles run long. Every tab shown opened meets
// the first row; folding the collapsible meets the second.

import { Slider, Switch, useEffect, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, SHELVES } from './example'

const NUMBERS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [count, setCount] = useState(3)
  const [long, setLong] = useState(false)
  const [last, setLast] = useState('songs')
  const [open, setOpen] = useState(true)
  const [seen, setSeen] = useState<readonly string[]>(['songs'])
  const opened = SHELVES.slice(0, count).filter((shelf) => seen.includes(shelf.id)).length
  useEffect(() => note(0, `${NUMBERS[opened]} of ${NUMBERS[count]?.toLowerCase()} tabs opened`), [opened, count])

  const select = (id: string) => {
    const now = seen.includes(id) ? seen : [...seen, id]
    setLast(id)
    setSeen(now)
    return SHELVES.slice(0, count).every((shelf) => now.includes(shelf.id)) ? meet(0) : undefined
  }
  const fold = (now: boolean) => {
    setOpen(now)
    return now ? undefined : meet(1)
  }
  const knobs = [
    <Slider key="count" label="Tabs" value={count} minimum={2} maximum={6} step={1} onChange={(value) => setCount(Math.round(value))} />,
    <Switch key="long" label="Long titles" value={long} onChange={setLong} />,
  ]
  const line = [propsLine('Tabs', { value: last }), propsLine('Collapsible', { title: 'Credits', open })].join(' ')
  return (
    <TryIt knobs={knobs} line={line}>
      <Example count={count} long={long} onSelect={select} onFold={fold} />
    </TryIt>
  )
}
