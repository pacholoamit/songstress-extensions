// The live part: the metronome. Its first tick meets the first row; a cleanup
// after a tick, the second, which says how often the cleanup has run.

import { useRef, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet, note }: PracticeProps) {
  const [ticked, setTicked] = useState(false)
  const cleanups = useRef(0)
  return (
    <TryIt>
      <Example
        onTick={() => {
          if (ticked) return
          setTicked(true)
          meet(0)
        }}
        onCleanup={() => {
          cleanups.current += 1
          note(1, cleanups.current === 1 ? 'Cleaned up once' : `Cleaned up ${cleanups.current} times`)
          meet(1)
        }}
      />
    </TryIt>
  )
}
