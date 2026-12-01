// The live part: the example, and the parts seen so far. The first part shows
// as the lesson opens; opening the other two meets the row.

import { useEffect, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Part } from './example'

const SEEN = ['One', 'Two', 'All three'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [seen, setSeen] = useState<readonly Part[]>(['identity'])
  useEffect(() => note(0, `${SEEN[seen.length - 1]} of three seen`), [seen.length])
  return (
    <TryIt>
      <Example
        onOpen={(part) => {
          const now = seen.includes(part) ? seen : [...seen, part]
          setSeen(now)
          return now.length === 3 ? meet(0) : undefined
        }}
      />
    </TryIt>
  )
}
