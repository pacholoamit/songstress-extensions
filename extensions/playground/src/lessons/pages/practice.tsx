// The live part: the two ways to the practice page. Its server renderer keeps
// how it was opened under the lesson's key; the lesson page reads that back,
// live under a sheet, or when the person comes back from the page. A page
// opened as a page meets the first row, as a sheet the second.

import { useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Seen } from './seen'

export function Practice({ meet }: PracticeProps) {
  const [seen] = useStored<Seen | null>(scratchKey('pages'), null)
  useEffect(() => {
    if (seen?.as?.includes('page')) meet(0)
    if (seen?.as?.includes('sheet')) meet(1)
  }, [seen])
  return (
    <TryIt>
      <Example />
    </TryIt>
  )
}
