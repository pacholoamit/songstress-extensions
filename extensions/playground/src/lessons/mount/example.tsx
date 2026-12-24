// #region example
import type { Action } from 'songstress/client'
import { Button, Stack, Text } from 'songstress/ui'
import { Counter, TEST_COMMAND } from './counter'

// The part, mounted here as its test mounts it, and how to run the test.
export function Example({ onCount, onCopy }: {
  onCount?: () => void
  onCopy?: () => void
}) {
  return (
    <Stack gap="small">
      <Counter onCount={onCount} />
      <Text style="code">{TEST_COMMAND}</Text>
      <Button title="Copy the test’s command" icon="copy" emphasis="secondary"
        onPress={(): Action => {
          onCopy?.()
          return { type: 'copy', text: TEST_COMMAND }
        }} />
    </Stack>
  )
}
// #endregion
