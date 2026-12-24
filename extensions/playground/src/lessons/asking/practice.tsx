// The live part: the three questions (Asking.tsx, which the guide draws too).
// What the last command of each kept reaches the page from the server.

import { useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Asking, metBy } from './Asking'
import type { Asked } from './server'

export function Practice({ meet }: PracticeProps) {
  const [asked] = useStored<Asked | null>(scratchKey('asking'), null)
  useEffect(() => {
    for (const row of metBy(asked)) meet(row)
  }, [asked])
  return (
    <TryIt>
      <Asking asked={asked} />
    </TryIt>
  )
}
