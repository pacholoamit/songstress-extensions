// The live part: a text field as the knobs set it, and a search field over a
// few songs. A name kept meets the first row; a search typed, the second.

import { Segmented, Switch, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Typed } from './example'

const LONGEST = [
  { value: '20', title: '20' },
  { value: '40', title: '40' },
  { value: 'any', title: 'Any' },
]
const ROW: Record<Typed, number> = { name: 0, search: 1 }

export function Practice({ meet }: PracticeProps) {
  const [multiline, setMultiline] = useState(false)
  const [longest, setLongest] = useState('40')
  const maxLength = longest === 'any' ? undefined : Number(longest)

  const knobs = (
    <>
      <Switch label="Several lines" value={multiline} onChange={setMultiline} />
      <Segmented label="Most characters" options={LONGEST} value={longest} onChange={setLongest} />
    </>
  )
  return (
    <TryIt knobs={knobs} line={propsLine('TextInput', { label: 'Playlist name', multiline, maxLength })}>
      <Example multiline={multiline} maxLength={maxLength} onTyped={(which) => meet(ROW[which])} />
    </TryIt>
  )
}
