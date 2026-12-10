// The live part: the button that opens the server's page, and what its
// command kept. Opening it meets the first row; the command run with one
// value, then the other, while the lesson is open, the second.

import { useEffect, useRef, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Kept } from './example'

export function Practice({ meet }: PracticeProps) {
  const [kept, , loading] = useStored<Kept | null>(scratchKey('server-once'), null)
  // The values the command ran with since the lesson opened, by its runs.
  const first = useRef<number | undefined>(undefined)
  const seen = useRef(new Set<boolean>())
  useEffect(() => {
    if (loading) return
    const runs = kept?.runs ?? 0
    if (first.current === undefined) first.current = runs
    else if (kept && runs > first.current) seen.current.add(kept.value)
    if (seen.current.size === 2) meet(1)
  }, [loading, kept])
  return (
    <TryIt>
      <Example onOpen={() => meet(0)} />
    </TryIt>
  )
}
