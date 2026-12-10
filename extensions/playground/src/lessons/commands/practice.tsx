// The live part: two numbers added on the server, once by client code (the
// value comes back: the first row) and once by a button's action (the
// command keeps that a press ran it, and that reaching the page while the
// lesson is open is the second row).

import { useStored } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Ran } from './example'

export function Practice({ meet }: PracticeProps) {
  const [ran, , loading] = useStored<Ran | null>(scratchKey('commands'), null)
  useArrived(ran, loading, () => {
    if (ran?.source === 'action') meet(1)
  })
  return (
    <TryIt>
      <Example onValue={() => meet(0)} />
    </TryIt>
  )
}
