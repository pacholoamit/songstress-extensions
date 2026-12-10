// The live part: the practice playlist's writes, each run on the server in
// the member's name. What the last write left reaches the page from the
// server: the playlist made with songs meets the first row, a song moved the
// second, the playlist deleted the third.

import { Stack, useEffect, useStored } from 'songstress/ui'
import { Refused } from '../../kit/Needs'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Written } from './server'

export function Practice({ meet }: PracticeProps) {
  const [written] = useStored<Written | null>(scratchKey('library-write'), null)
  const done = written?.done ?? []
  useEffect(() => {
    if (done.includes('make') && done.includes('add')) meet(0)
    if (done.includes('move')) meet(1)
    if (done.includes('delete')) meet(2)
  }, [written])
  return (
    <TryIt>
      <Stack gap="medium">
        {written?.refused ? <Refused name={written.refused} /> : null}
        <Example written={written} />
      </Stack>
    </TryIt>
  )
}
