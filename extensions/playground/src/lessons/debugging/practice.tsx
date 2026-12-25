// The live part: a line written to Playground's log by client code in this
// app, and one by a server command; each says where it came from.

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
