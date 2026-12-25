// The live part: what the settings hold, followed as they change, and what the
// button under them said. Both are done on Playground's settings page (an
// admin's button stands in Manage), another page than this one: a change to
// Greeting its listener (client.ts) heard, on any page since the lesson first
// showed, meets the first row; a greeting the button kept for the member, the
// second ("Do it again" forgets it).

import { useEffect, useStore, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { changes } from './changes'
import { Example } from './example'

export function Practice({ meet }: PracticeProps) {
  const [said] = useStored<{ said: string } | null>(scratchKey('settings'), null)
  const heard = useStore(changes, (state) => state.events)
  useEffect(() => {
    if (heard.includes('greeting')) meet(0)
    if (said) meet(1)
  }, [heard, said])
  return (
    <TryIt>
      <Example />
    </TryIt>
  )
}
