// The live part: a notice in the tone chosen, told by an action or by code,
// and the actions that tell without asking. The notice's "Answer it" runs a
// server command, which keeps the answer for the member: reaching the page
// meets the first row. Telling one from code meets the second.

import { Segmented, Text, useEffect, useState, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Tone } from './example'

const TONES: { value: Tone; title: string }[] = [
  { value: 'info', title: 'Info' },
  { value: 'success', title: 'Success' },
  { value: 'warning', title: 'Warning' },
  { value: 'danger', title: 'Danger' },
]

interface Answered {
  tone: Tone
  source: string
}

export function Practice({ meet }: PracticeProps) {
  const [tone, setTone] = useState<Tone>('info')
  const [answered] = useStored<Answered | null>(scratchKey('notices'), null)
  useEffect(() => {
    if (answered) meet(0)
  }, [answered])
  const knobs = <Segmented label="Tone" value={tone} options={TONES} onChange={(value) => setTone(value as Tone)} />
  return (
    <TryIt knobs={knobs}>
      <Example tone={tone} onTold={() => meet(1)} />
      <Text tone="muted">{answered ? `Answered a ${answered.tone} notice, by an ${answered.source}` : 'No notice answered yet'}</Text>
    </TryIt>
  )
}
