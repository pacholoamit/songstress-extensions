// The live part: the command the test runs, run here for real, and the command
// that runs the test. Running it meets the first row; copying, the second.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Example onDid={(did) => {
        meet(did === 'run' ? 0 : 1)
      }} />
    </TryIt>
  )
}
