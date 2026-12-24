// The live part: a date picker held to the tour's nights, or to none. A night
// inside them meets the first row; the first night itself, the second.

import { Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const FIRST = '2027-03-01'
const LAST = '2027-03-31'

export function Practice({ meet }: PracticeProps) {
  const [bounded, setBounded] = useState(true)
  const minimum = bounded ? FIRST : undefined
  const maximum = bounded ? LAST : undefined

  // A YYYY-MM-DD day sorts as text: inside the bounds is between them.
  const picked = (day: string) => {
    if (!bounded || day < FIRST || day > LAST) return undefined
    const inside = meet(0)
    return (day === FIRST ? meet(1) : undefined) ?? inside
  }

  return (
    <TryIt knobs={<Switch label="Bounds" value={bounded} onChange={setBounded} />} line={propsLine('DatePicker', { label: 'Concert night', minimum, maximum })}>
      <Example minimum={minimum} maximum={maximum} onPick={picked} />
    </TryIt>
  )
}
