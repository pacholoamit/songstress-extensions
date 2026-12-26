// The live part: the command the test runs, run here for real, and the command
// that runs the test. Running it meets the first row; copying, the second.

import { Stack } from 'songstress/ui'
import { TestCommand } from '../../kit/TestCommand'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { testCommand } from '../../kit/words'
import { Example } from './example'

export const TEST = testCommand('mock-host/greet')

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Stack gap="medium">
        <Example onRun={() => meet(0)} />
        <TestCommand command={TEST} onCopy={() => meet(1)} />
      </Stack>
    </TryIt>
  )
}
