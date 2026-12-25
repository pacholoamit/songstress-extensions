// The command that runs a lesson's own test, and the button that copies it:
// under the live part of a lesson that teaches a test, or whose test shows
// what its page can't (a server out of reach, say).

import type { Action } from 'songstress/client'
import { Button, Stack, Text } from 'songstress/ui'
import { WORDS } from './words'

export function TestCommand({ command, onCopy }: { command: string; onCopy?: () => void }) {
  return (
    <Stack gap="small">
      <Text style="code">{command}</Text>
      <Button
        title={WORDS.copyTest}
        icon="copy"
        emphasis="secondary"
        onPress={(): Action => {
          onCopy?.()
          return { type: 'copy', text: command }
        }}
      />
    </Stack>
  )
}
