// The live part: a note kept in a stored store, which the server's command
// changes a field of. Writing the note meets the first row; the server's line
// arriving while the lesson is open, the second; clearing it, the third.

import { useHydrated, useStore } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, note } from './example'

export function Practice({ meet }: PracticeProps) {
  const server = useStore(note, (state) => state.server)
  useArrived(server, !useHydrated(note), () => {
    if (server !== null) meet(1)
  })
  return (
    <TryIt>
      <Example onDid={(did) => meet(did === 'write' ? 0 : 2)} />
    </TryIt>
  )
}
