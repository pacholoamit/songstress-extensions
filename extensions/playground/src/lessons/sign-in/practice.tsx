// The live part: whether the member is signed in to the practice service, as
// its handler keeps it. Signed in while the lesson is open meets the first
// row; signed out after it, the second.

import { useEffect, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Kept } from './example'

export function Practice({ meet, met }: PracticeProps) {
  const [kept, , loading] = useStored<Kept | null>(scratchKey('sign-in'), null)
  const signedIn = met.includes(0)
  useEffect(() => {
    if (loading || !kept) return
    if (kept.signedIn) meet(0)
    else if (signedIn) meet(1)
  }, [loading, kept, signedIn])
  return (
    <TryIt>
      <Example />
    </TryIt>
  )
}
