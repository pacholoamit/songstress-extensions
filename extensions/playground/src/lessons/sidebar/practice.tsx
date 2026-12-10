// The live part: Playground's own badge, set three ways in this app, and the
// entries its manifest declares. Each kind of badge answered meets its row.

import type { SidebarBadge } from 'songstress/client'
import { Stack, Text, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const ROW = { number: 0, dot: 1, none: 2 } as const

const shownAs = (badge: SidebarBadge | undefined) => {
  if (badge === undefined) return 'Playground’s entry has no badge from this lesson yet'
  if (badge === null) return 'The badge is gone'
  return badge === 'dot' ? 'The badge shows a dot' : `The badge shows ${badge}`
}

export function Practice({ meet }: PracticeProps) {
  const [badge, setBadge] = useState<SidebarBadge | undefined>(undefined)
  const onSet = (to: SidebarBadge) => {
    setBadge(to)
    if (to === null) return meet(ROW.none)
    return meet(to === 'dot' ? ROW.dot : ROW.number)
  }
  return (
    <TryIt>
      <Stack gap="medium">
        <Example onSet={onSet} />
        <Text tone="muted">{shownAs(badge)}</Text>
      </Stack>
    </TryIt>
  )
}
