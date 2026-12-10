// The live part: one small file fetched on the server, and a message signed
// there. The fetch answered meets the first row; the digest, the second.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Example onAnswer={(asked) => meet(asked === 'fetch' ? 0 : 1)} />
    </TryIt>
  )
}
