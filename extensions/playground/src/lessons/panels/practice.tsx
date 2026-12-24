// The live part: the switch that shows Playground's practice panels on
// Songstress's own screens, and where they were drawn, which their server
// renderer keeps. One place meets the first row, a second place the second,
// the player's Related tab, on the web and the desktop, the third.

import { useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Drawn } from './server'

const NONE: Drawn = {}

export function Practice({ meet }: PracticeProps) {
  const [drawn] = useStored<Drawn | null>(scratchKey('panels'), null)
  const places = Object.keys(drawn ?? NONE)
  useEffect(() => {
    if (places.length > 0) meet(0)
    if (places.length > 1) meet(1)
    if (places.includes('now-playing')) meet(2)
  }, [drawn])
  return (
    <TryIt>
      <Example drawn={drawn ?? NONE} />
    </TryIt>
  )
}
