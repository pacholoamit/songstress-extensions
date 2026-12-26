// The live part: what a required setting holds back while it is empty, and what
// runs once it is filled in, said part by part: Playground has no such setting
// of its own, which would hold back every lesson. Filling the field in meets
// the first row; copying the command of the small extension's test, the second.

import { Stack } from 'songstress/ui'
import { TestCommand } from '../../kit/TestCommand'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { testCommand } from '../../kit/words'
import { Example } from './example'

export const TEST = testCommand('required/sync')

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Stack gap="medium">
        <Example onFill={() => meet(0)} />
        <TestCommand command={TEST} onCopy={() => meet(1)} />
      </Stack>
    </TryIt>
  )
}
