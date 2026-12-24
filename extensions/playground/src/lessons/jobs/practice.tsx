// The live part: the practice job's place, as the job keeps it for the member.
// A start reaching the page while the lesson is open meets the first row; the
// last slice kept, then or on a later show, the second.

import { useEffect, useStored } from 'songstress/ui'
import { useArrived } from '../../kit/arrived'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Place, SLICES } from './example'

export function Practice({ meet, met }: PracticeProps) {
  const [place, , loading] = useStored<Place | null>(scratchKey('jobs'), null)
  useArrived(place, loading, () => meet(0))
  const started = met.includes(0)
  useEffect(() => {
    if (started && place?.slice === SLICES) meet(1)
  }, [started, place])
  return (
    <TryIt>
      <Example />
    </TryIt>
  )
}
