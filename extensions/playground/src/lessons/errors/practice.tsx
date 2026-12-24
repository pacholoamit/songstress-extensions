// The live part: three calls that Songstress refuses, safely (nothing is
// written, nothing leaves the server), and the code each refusal carried.

import { useEffect, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const SEEN = ['One', 'Two', 'All three'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [codes, setCodes] = useState<readonly string[]>([])
  useEffect(() => note(0, codes.length === 0 ? '' : `${SEEN[Math.min(codes.length, 3) - 1]} of three codes seen`), [codes.length])
  return (
    <TryIt>
      <Example
        onRefused={(code) => {
          const now = codes.includes(code) ? codes : [...codes, code]
          setCodes(now)
          return now.length >= 3 ? meet(0) : undefined
        }}
      />
    </TryIt>
  )
}
