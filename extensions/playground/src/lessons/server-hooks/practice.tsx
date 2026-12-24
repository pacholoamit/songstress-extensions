// The live part: what the server's hooks kept for the member while this
// lesson is open. A mark or a rating arriving meets the first row; a play,
// the second (not needed for Done: a play started offline is never told).

import { useStored } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Heard } from './example'

const MARKED = /^(Marked|Unmarked|Gave) /

export function Practice({ meet }: PracticeProps) {
  const [heard, , loading] = useStored<Heard[]>(scratchKey('server-hooks'), [])
  useArrived(heard, loading, () => {
    if (heard.some((event) => MARKED.test(event.line))) meet(0)
    if (heard.some((event) => event.line.startsWith('Started '))) meet(1)
  })
  return (
    <TryIt>
      <Example />
    </TryIt>
  )
}
