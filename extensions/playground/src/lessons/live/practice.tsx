// The live part: a message the server posts, heard by the example, and the
// server's live page, whose renders it keeps. A message heard meets the
// first row; two renders since the lesson opened (the page opened, then
// drawn again by its button or by a refresh) the second.

import { Stack, Text, useEffect, useRef, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Live } from './server'

export function Practice({ meet }: PracticeProps) {
  const [live, , loading] = useStored<Live | null>(scratchKey('live'), null)
  const before = useRef<number | undefined>(undefined)
  const renders = live?.renders ?? 0
  useEffect(() => {
    if (loading) return
    if (before.current === undefined) before.current = renders
    else if (renders - before.current >= 2) meet(1)
  }, [loading, renders])
  return (
    <TryIt>
      <Stack gap="medium">
        <Example onHeard={() => meet(0)} />
        <Text tone="muted">{renders > 0 ? `The live page has rendered ${renders === 1 ? 'once' : `${renders} times`}` : 'The live page has not rendered yet'}</Text>
      </Stack>
    </TryIt>
  )
}
