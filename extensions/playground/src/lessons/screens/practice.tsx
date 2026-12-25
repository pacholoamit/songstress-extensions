// The live part: a kind of screen to choose, and the button that opens the
// practice page as that kind. Its server renderer keeps the kinds it answered
// and whether the app asked a list for more rows; the lesson reads that back
// when the person comes back. Three kinds meet the first row, more rows the
// second.

import { Segmented, Stack, Text, useEffect, useState, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import type { Seen } from '../pages/seen'
import { Example, type Kind } from './example'

const KINDS: { value: Kind; title: string }[] = [
  { value: 'list', title: 'List' },
  { value: 'grid', title: 'Grid' },
  { value: 'tree', title: 'Tree' },
  { value: 'detail', title: 'Detail' },
]

const COUNTED = ['', 'One of three kinds opened', 'Two of three kinds opened', 'Three of three kinds opened']

export function Practice({ meet, note }: PracticeProps) {
  const [kind, setKind] = useState<Kind>('list')
  const [seen] = useStored<Seen | null>(scratchKey('screens'), null)
  const opened = seen?.kinds ?? []
  useEffect(() => {
    note(0, COUNTED[Math.min(opened.length, 3)] ?? '')
    if (opened.length >= 3) meet(0)
    if (seen?.more) meet(1)
  }, [seen])
  const knobs = <Segmented label="Kind" value={kind} options={KINDS} onChange={(value) => setKind(value as Kind)} />
  return (
    <TryIt knobs={knobs}>
      <Stack gap="small">
        <Example kind={kind} />
        <Text tone="muted">{opened.length > 0 ? `Opened so far: ${opened.join(', ')}` : 'Nothing opened yet'}</Text>
      </Stack>
    </TryIt>
  )
}
