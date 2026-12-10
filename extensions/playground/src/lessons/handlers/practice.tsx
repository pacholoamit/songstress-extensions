// The live part: one switch wired to a function, one to an action. The
// function's run meets the first row; what the command kept, arriving while
// the lesson is open, the second.

import { useStored } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Heard } from './example'

export function Practice({ meet }: PracticeProps) {
  const [heard, , loading] = useStored<Heard | null>(scratchKey('handlers'), null)
  useArrived(heard, loading, () => meet(1))
  return (
    <TryIt>
      <Example onFunction={() => meet(0)} />
    </TryIt>
  )
}
