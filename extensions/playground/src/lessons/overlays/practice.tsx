// The live part: the switch that turns Playground's practice overlay on in
// this app, and code's word on whether it shows. Its Done, kept by the
// server's command, meets the first row; Playground's item in its name
// chip's menu the second; hidden from code then shown again the third.

import { Stack, Text, useEffect, useState, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Finished } from './server'

const said = (from: readonly string[]) =>
  from.length === 0 ? 'Not finished yet' : `Finished from: ${from.join(', ')}`

export function Practice({ meet }: PracticeProps) {
  const [finished] = useStored<Finished | null>(scratchKey('overlays'), null)
  const [hidden, setHidden] = useState(false)
  const from: readonly string[] = finished?.from ?? []
  useEffect(() => {
    if (from.includes('action')) meet(0)
    if (from.includes('menu')) meet(1)
  }, [finished])
  const onShown = (shown: boolean) => {
    setHidden(!shown)
    return shown && hidden ? meet(2) : undefined
  }
  return (
    <TryIt>
      <Stack gap="medium">
        <Example onShown={onShown} />
        <Text tone="muted">{said(from)}</Text>
      </Stack>
    </TryIt>
  )
}
