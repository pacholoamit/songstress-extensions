// The live part: the button as the knobs set it, and what it has been pressed
// with. Three different emphases meet the first row; starting again from a
// count above 0, the second.

import type { Emphasis } from 'songstress'
import { EMPHASES, Segmented, Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const SHORT = 'Press me'
const LONG = 'Press me to add one more to the count'
const TITLES: Record<Emphasis, string> = { primary: 'Primary', secondary: 'Secondary', quiet: 'Quiet', danger: 'Danger' }
const OPTIONS = EMPHASES.map((value) => ({ value, title: TITLES[value] }))
const SEEN = ['One', 'Two', 'Three'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [emphasis, setEmphasis] = useState<Emphasis>('primary')
  const [busy, setBusy] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [long, setLong] = useState(false)
  const [pressedWith, setPressedWith] = useState<readonly Emphasis[]>([])
  const title = long ? LONG : SHORT

  // Start again is pressed only above 0: a count of 0 is a start again.
  const counted = (next: number) => {
    if (next === 0) return meet(1)
    const now = pressedWith.includes(emphasis) ? pressedWith : [...pressedWith, emphasis]
    setPressedWith(now)
    note(0, `${SEEN[Math.min(now.length, 3) - 1]} of three emphases`)
    return now.length >= 3 ? meet(0) : undefined
  }

  const knobs = (
    <>
      <Segmented label="Emphasis" options={OPTIONS} value={emphasis} onChange={(value) => setEmphasis(value as Emphasis)} />
      <Switch label="Busy" value={busy} onChange={setBusy} />
      <Switch label="Disabled" value={disabled} onChange={setDisabled} />
      <Switch label="Long title" value={long} onChange={setLong} />
    </>
  )
  return (
    <TryIt knobs={knobs} line={propsLine('Button', { title, icon: 'add', emphasis, busy, disabled })}>
      <Example title={title} emphasis={emphasis} busy={busy} disabled={disabled} onCount={counted} />
    </TryIt>
  )
}
