// The live part: what the settings hold, followed as they change, and what the
// button under them said. A change to Greeting heard while the lesson is open
// meets the first row; the button's greeting arriving, the second.

import { useStored } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  const [said, , loading] = useStored<{ said: string } | null>(scratchKey('settings'), null)
  useArrived(said, loading, () => meet(1))
  return (
    <TryIt>
      <Example onChange={(key) => {
        if (key === 'greeting') meet(0)
      }} />
    </TryIt>
  )
}
