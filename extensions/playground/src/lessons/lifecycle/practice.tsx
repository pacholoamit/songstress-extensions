// The live part: what Playground's own hooks kept, asked of the server. An
// answer meets the first row; one whose "switched on" differs from the first
// answer of this visit (an admin switched Playground off and on), the second.

import { useRef } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Told } from './example'

export function Practice({ meet }: PracticeProps) {
  const first = useRef<string | undefined>(undefined)
  const onRead = (told: Told) => {
    const enabled = told.enabled?.at ?? ''
    if (first.current === undefined) first.current = enabled
    else if (enabled !== first.current) meet(1)
    return meet(0)
  }
  return (
    <TryIt>
      <Example onRead={onRead} />
    </TryIt>
  )
}
