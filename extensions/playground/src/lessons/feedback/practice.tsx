// The live part: progress, what shows while loading, empty or ready, and a
// callout with a button, with a knob for each. Progress at its end meets the
// first row; loading turned on and then off the second; the callout's button
// the third.

import { Segmented, Select, Slider, Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Tone } from './example'

const TONES: readonly Tone[] = ['info', 'success', 'warning', 'danger']

export function Practice({ meet, note }: PracticeProps) {
  const [read, setRead] = useState(0.4)
  const [ring, setRing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [tone, setTone] = useState<Tone>('warning')

  const drag = (value: number) => {
    const now = Math.round(value * 10) / 10
    setRead(now)
    return now === 1 ? meet(0) : undefined
  }
  const load = (on: boolean) => {
    setLoading(on)
    if (on) {
      setLoaded(true)
      note(1, 'On. Now turn it off.')
      return undefined
    }
    note(1, '')
    return loaded ? meet(1) : undefined
  }
  const knobs = [
    <Slider key="read" label="How far" value={read} minimum={0} maximum={1} step={0.1} onChange={drag} />,
    <Segmented key="variant" label="Drawn as" value={ring ? 'ring' : 'bar'} options={[{ value: 'bar', title: 'bar' }, { value: 'ring', title: 'ring' }]} onChange={(value) => setRing(value === 'ring')} />,
    <Switch key="loading" label="Loading" value={loading} onChange={load} />,
    <Select key="tone" label="Callout tone" value={tone} options={TONES.map((value) => ({ value, title: value }))} onChange={(value) => setTone(value as Tone)} />,
  ]
  const line = propsLine('Progress', { value: loading ? undefined : read, variant: ring ? 'ring' : 'bar' })
  return (
    <TryIt knobs={knobs} line={line}>
      <Example read={read} ring={ring} loading={loading} tone={tone} onRetry={() => meet(2)} />
    </TryIt>
  )
}
