// The live part: a line kept in a stored store, and whether the server has it.
// Writing one meets the first row; copying the command of the test that takes
// the server away, the second. A line that waited on the device and then
// landed meets the last: `onConfirm` is told of no other.

import { Stack, useEffect } from 'songstress/ui'
import { TestCommand } from '../../kit/TestCommand'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { testCommand } from '../../kit/words'
import { Example, line } from './example'

export const TEST = testCommand('offline/offline')

export function Practice({ meet }: PracticeProps) {
  useEffect(() => line.persist.onConfirm(() => {
    meet(2)
  }), [])
  return (
    <TryIt>
      <Stack gap="medium">
        <Example onWrite={() => meet(0)} />
        <TestCommand command={TEST} onCopy={() => meet(1)} />
      </Stack>
    </TryIt>
  )
}
