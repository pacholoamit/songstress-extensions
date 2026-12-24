// The live part: the switch that shows Playground's practice status item in
// the player bar, and the buttons that set it from code and hand it back. A tap
// on the item, kept by its server command, meets the first row; a status set
// from code the second; handed back after that, the third.

import { Stack, Text, useEffect, useState, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Tapped } from './server'

export function Practice({ meet }: PracticeProps) {
  const [tapped] = useStored<Tapped | null>(scratchKey('status'), null)
  const [set, setSet] = useState<boolean | undefined>(undefined)
  useEffect(() => {
    if (tapped) meet(0)
  }, [tapped])
  const onSet = (now: boolean) => {
    const was = set
    setSet(now)
    if (now) return meet(1)
    return was ? meet(2) : undefined
  }
  return (
    <TryIt>
      <Stack gap="medium">
        <Example onSet={onSet} />
        <Text tone="muted">{tapped ? `Tapped, told ${tapped.song === 'none' ? 'no song' : tapped.song}` : 'Not tapped yet'}</Text>
        {set === undefined ? null : <Text tone="muted">{set ? 'Code sets it in this app' : 'Its renderer draws it again'}</Text>}
      </Stack>
    </TryIt>
  )
}
