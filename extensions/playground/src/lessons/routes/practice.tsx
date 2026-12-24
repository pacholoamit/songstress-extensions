// The live part: the command that calls the practice route, with the name the
// person types in it, and what the route kept of its last call. Copying the
// command meets the first row; a call reaching the page while the lesson is
// open, the second.

import { useStored } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Heard } from './example'

export function Practice({ meet }: PracticeProps) {
  const [heard, , loading] = useStored<Heard | null>(scratchKey('routes'), null)
  useArrived(heard, loading, () => meet(1))
  return (
    <TryIt>
      <Example onCopy={() => meet(0)} />
    </TryIt>
  )
}
