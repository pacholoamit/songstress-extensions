// The live part: the counter. Reaching three meets the first row; an undo
// after that, the second.

import { useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { type Change, Example } from './example'

export function Practice({ meet, note }: PracticeProps) {
  const [reached, setReached] = useState(false)
  const counted = (now: number, change: Change) => {
    if (change === 'undo') return reached ? meet(1) : undefined
    if (now < 3) {
      note(0, `At ${now}`)
      return undefined
    }
    setReached(true)
    return meet(0)
  }
  return (
    <TryIt>
      <Example onCount={counted} />
    </TryIt>
  )
}
