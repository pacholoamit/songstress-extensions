// The live part: a switch and the checkbox it unlocks, as the knobs set them.
// A control that has told both true and false meets its row.

import { Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Toggle } from './example'

const SHORT = 'Send plays'
const LONG = 'Send each song I finish to my listening history on the other service'
const HELP = 'Each song you finish is sent once.'
const ROW: Record<Toggle, number> = { switch: 0, checkbox: 1 }

export function Practice({ meet, note }: PracticeProps) {
  const [help, setHelp] = useState(true)
  const [long, setLong] = useState(false)
  const [told, setTold] = useState<Readonly<Record<Toggle, readonly boolean[]>>>({ switch: [], checkbox: [] })
  const label = long ? LONG : SHORT
  const helpLine = help ? HELP : undefined

  const toggled = (which: Toggle, on: boolean) => {
    const seen = told[which].includes(on) ? told[which] : [...told[which], on]
    setTold({ ...told, [which]: seen })
    const both = seen.length === 2
    note(ROW[which], both ? 'On and off seen' : on ? 'On seen, now off' : 'Off seen, now on')
    return both ? meet(ROW[which]) : undefined
  }

  const knobs = (
    <>
      <Switch label="Help line" value={help} onChange={setHelp} />
      <Switch label="Long label" value={long} onChange={setLong} />
    </>
  )
  return (
    <TryIt knobs={knobs} line={propsLine('Switch', { label, help: helpLine })}>
      <Example label={label} help={helpLine} onToggle={toggled} />
    </TryIt>
  )
}
