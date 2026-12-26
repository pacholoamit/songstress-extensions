// The live part: long work done in slices on the server, one a press, its
// place kept for the member. The last slice meets the first row; copying the
// command of the test that stops the code halfway, the second.

import { Stack, useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TestCommand } from '../../kit/TestCommand'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { testCommand } from '../../kit/words'
import { Example } from './example'
import type { Place } from './server'
import { SONGS } from './songs'

export const TEST = testCommand('crashes/slices')

export function Practice({ meet, note }: PracticeProps) {
  const [place] = useStored<Place | null>(scratchKey('crashes'), null)
  const songs = place?.songs ?? 0
  useEffect(() => {
    if (songs > 0) note(0, `${songs} of ${SONGS}`)
    if (songs === SONGS) meet(0)
  }, [songs])
  return (
    <TryIt>
      <Stack gap="medium">
        <Example />
        <TestCommand command={TEST} onCopy={() => meet(1)} />
      </Stack>
    </TryIt>
  )
}
