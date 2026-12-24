// The live part: a load you ask for, and one that fails on purpose. A load
// you asked for that answered meets the first row; a refusal, the second.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Example
        onSettled={(failed, asked) => {
          if (failed) meet(1)
          else if (asked > 0) meet(0)
        }}
      />
    </TryIt>
  )
}
