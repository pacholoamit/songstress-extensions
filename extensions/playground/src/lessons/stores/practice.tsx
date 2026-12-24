// The live part: two parts that read one store. Adding a song meets the first
// row; skipping to the next, the second. Both parts draw each change.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Example onPress={(what) => meet(what === 'add' ? 0 : 1)} />
    </TryIt>
  )
}
