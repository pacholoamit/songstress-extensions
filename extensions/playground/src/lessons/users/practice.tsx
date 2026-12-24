// The live part: the members of this server by the names they show, read on
// the server, and one of them asked for again by their id (Members.tsx, which
// the guide draws too).

import { useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Members, metBy } from './Members'
import type { Read } from './server'

export function Practice({ meet }: PracticeProps) {
  const [kept] = useStored<Read | null>(scratchKey('users'), null)
  useEffect(() => {
    for (const row of metBy(kept)) meet(row)
  }, [kept])
  return (
    <TryIt>
      <Members kept={kept} />
    </TryIt>
  )
}
