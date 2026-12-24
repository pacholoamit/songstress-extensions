// The live part: a line written in this app's console, and one written by a
// server command into Playground's log; each says where it went.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Example onWritten={(side) => meet(side === 'app' ? 0 : 1)} />
    </TryIt>
  )
}
