// The live part: a part of the server chosen, the test of it named, and the
// command that runs that test. Copying the job's meets the first row; the
// route's, the second.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Example onCopy={(part) => {
        meet(part === 'job' ? 0 : 1)
      }} />
    </TryIt>
  )
}
