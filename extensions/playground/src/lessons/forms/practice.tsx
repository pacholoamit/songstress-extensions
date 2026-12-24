// The live part: the button that opens the practice form, and what the
// server's command kept of the last one sent. Opening it meets the first row;
// a form sent while the lesson is open, the second.

import { useStored } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Sent } from './example'

export function Practice({ meet }: PracticeProps) {
  const [sent, , loading] = useStored<Sent | null>(scratchKey('forms'), null)
  useArrived(sent, loading, () => {
    if (sent?.source === 'form') meet(1)
  })
  return (
    <TryIt>
      <Example onOpen={() => meet(0)} />
    </TryIt>
  )
}
