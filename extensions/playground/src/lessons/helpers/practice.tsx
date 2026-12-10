// The live part: two titles scored on the server. A pair at 65 or more meets
// the first row; a pair under it, the second.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Example onScored={(scored) => meet(scored.kept ? 0 : 1)} />
    </TryIt>
  )
}
