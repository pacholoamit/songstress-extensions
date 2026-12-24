// The live part: a line kept with a write on condition of the revision read,
// and a count added to twice at once on the server. A write kept meets the
// first row; one refused because the key moved on, the second; an exact count,
// the third.

import { Stack } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Count } from './count'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  return (
    <TryIt>
      <Stack gap="large">
        <Example onWrite={(write) => meet(write.written ? 0 : 1)} />
        <Count onExact={() => meet(2)} />
      </Stack>
    </TryIt>
  )
}
