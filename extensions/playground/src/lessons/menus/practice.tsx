// The live part: the switch that shows Playground's practice item in
// Songstress's menus, and the places it ran from, which the server's command
// keeps. One place meets the first row, a second the second, the player's
// menu (shown only while a favourite plays) the third.

import { Stack, Text, useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Tried } from './server'

const NONE: readonly string[] = []

export function Practice({ meet }: PracticeProps) {
  const [tried] = useStored<Tried | null>(scratchKey('menus'), null)
  const ran = tried?.places ?? NONE
  useEffect(() => {
    if (ran.length > 0) meet(0)
    if (ran.length > 1) meet(1)
    if (ran.includes('player/actions')) meet(2)
  }, [tried])
  return (
    <TryIt>
      <Stack gap="medium">
        <Example ran={ran} />
        <Text tone="muted">{ran.length > 0 ? `Ran from: ${ran.join(', ')}` : 'No practice item has run yet'}</Text>
      </Stack>
    </TryIt>
  )
}
