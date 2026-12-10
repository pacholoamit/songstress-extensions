// The live part: the three questions. What the last command of each kept
// reaches the page from the server: a line kept meets the first row, a line
// forgotten on a yes the second, a picture kept the third.

import { Stack, Text, useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Asked } from './server'

const lineOf = (asked: Asked | null) => {
  if (asked?.forgotten) return 'The line is forgotten'
  if (asked?.said !== undefined) return `${asked.to} got "${asked.said}", from an ${asked.source}`
  return 'Nothing asked yet'
}

export function Practice({ meet }: PracticeProps) {
  const [asked] = useStored<Asked | null>(scratchKey('asking'), null)
  useEffect(() => {
    if (asked?.said !== undefined) meet(0)
    if (asked?.forgotten) meet(1)
    if (asked?.picture) meet(2)
  }, [asked])
  return (
    <TryIt>
      <Stack gap="small">
        <Example />
        <Text tone="muted">{lineOf(asked)}</Text>
        {asked?.picture ? <Text key="picture" tone="muted">{`Kept: ${asked.picture}`}</Text> : null}
      </Stack>
    </TryIt>
  )
}
