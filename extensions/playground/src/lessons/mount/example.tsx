// #region example
import { Stack } from 'songstress/ui'
import { TestCommand } from '../../kit/TestCommand'
import { testCommand } from '../../kit/words'
import { Counter } from './counter'

/** The command that runs the counter's test. */
export const TEST = testCommand('mount/counter')

// The part, mounted here as its test mounts it, and how to run the test.
export function Example({ onCount, onCopy }: {
  onCount?: () => void
  onCopy?: () => void
}) {
  return (
    <Stack gap="small">
      <Counter onCount={onCount} />
      <TestCommand command={TEST} onCopy={onCopy} />
    </Stack>
  )
}
// #endregion
