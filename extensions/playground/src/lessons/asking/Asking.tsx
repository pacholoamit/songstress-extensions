// The three questions as both live parts draw them, the app's (practice.tsx)
// and the guide's (guide.tsx): the example's buttons, every one an action,
// and what the last command of each kept, read from the server. A line kept
// meets the first row, a line forgotten on a yes the second, a picture kept
// the third.

import { Stack, Text } from 'songstress/ui'
import { Example } from './example'
import type { Asked } from './server'

const lineOf = (asked: Asked | null | undefined) => {
  if (asked?.forgotten) return 'The line is forgotten'
  if (asked?.said !== undefined) return `${asked.to} got "${asked.said}", from an ${asked.source}`
  return 'Nothing asked yet'
}

/** The rows what was kept meets. */
export const metBy = (asked: Asked | null | undefined): number[] => [
  ...(asked?.said !== undefined ? [0] : []),
  ...(asked?.forgotten ? [1] : []),
  ...(asked?.picture ? [2] : []),
]

export function Asking({ asked }: { asked: Asked | null | undefined }) {
  return (
    <Stack gap="small">
      <Example />
      <Text tone="muted">{lineOf(asked)}</Text>
      {asked?.picture ? <Text key="picture" tone="muted">{`Kept: ${asked.picture}`}</Text> : null}
    </Stack>
  )
}
