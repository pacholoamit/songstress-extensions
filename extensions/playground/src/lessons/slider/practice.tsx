// The live part: the slider over the range the knobs choose. 0.5 on the 0 to
// 1 range meets the first row; both ends of any range, the second.

import { Segmented, Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const RANGES = {
  unit: { title: '0 to 1', minimum: 0, maximum: 1, step: 0.1 },
  percent: { title: '0 to 100', minimum: 0, maximum: 100, step: 1 },
  gain: { title: 'Minus 12 to 12', minimum: -12, maximum: 12, step: 0.5 },
} as const
type Range = keyof typeof RANGES
const OPTIONS = Object.entries(RANGES).map(([value, range]) => ({ value, title: range.title }))

/** Equal as a phone's float of it is: within a millionth. */
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6

export function Practice({ meet, note }: PracticeProps) {
  const [range, setRange] = useState<Range>('unit')
  const [stepped, setStepped] = useState(true)
  const [ends, setEnds] = useState<readonly string[]>([])
  const { minimum, maximum, step } = RANGES[range]
  const given = stepped ? step : undefined

  const slid = (value: number) => {
    const end = near(value, minimum) ? 'low' : near(value, maximum) ? 'high' : undefined
    const now = end === undefined || ends.includes(end) ? ends : [...ends, end]
    setEnds(now)
    if (end) note(1, now.length === 2 ? 'Both ends reached' : 'One end reached')
    const half = range === 'unit' && near(value, 0.5) ? meet(0) : undefined
    return (now.length === 2 && end ? meet(1) : undefined) ?? half
  }

  const knobs = (
    <>
      <Segmented label="Range" options={OPTIONS} value={range} onChange={(value) => setRange(value as Range)} />
      <Switch label="Step given" value={stepped} onChange={setStepped} />
    </>
  )
  return (
    <TryIt knobs={knobs} line={propsLine('Slider', { label: 'Level', minimum, maximum, step: given })}>
      <Example minimum={minimum} maximum={maximum} step={given} onSlide={slid} />
    </TryIt>
  )
}
