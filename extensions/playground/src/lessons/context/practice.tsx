// The live part: a condition the validator reads as it is typed, and the
// switch that sets ctx.practice in this app, which shows Playground's
// practice entry. A refusal then a condition taken meets the first row; the
// practice page drawn by the server, read back from what it kept, the second.

import { Stack, Text, useEffect, useRef, useState, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, refusals } from './example'

export function Practice({ meet }: PracticeProps) {
  const [when, setWhen] = useState("ctx.practice && platform != 'ios'")
  const refusedOnce = useRef(false)
  const [opened] = useStored<{ platform: string } | null>(scratchKey('context'), null)
  useEffect(() => {
    if (opened) meet(1)
  }, [opened])
  const onWhen = (next: string) => {
    setWhen(next)
    if (refusals(next).length > 0) refusedOnce.current = true
    else if (refusedOnce.current) return meet(0)
    return undefined
  }
  return (
    <TryIt>
      <Stack gap="medium">
        <Example when={when} onWhen={onWhen} />
        <Text tone="muted">{opened ? `The practice page was drawn for ${opened.platform}` : 'The practice page has not been drawn yet'}</Text>
      </Stack>
    </TryIt>
  )
}
