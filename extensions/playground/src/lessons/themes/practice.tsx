// The live part: the look the app tells client code, and Playground's practice
// theme file as the server reads it. The practice theme showing meets the
// first row; another look after it, the second. The hook's listener is set
// once, so what it reads of the rows met is held in a ref.

import { Stack, useRef } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, PRACTICE } from './example'
import { TheFile } from './file'

export function Practice({ meet, met }: PracticeProps) {
  const picked = useRef(false)
  picked.current ||= met.includes(0)
  return (
    <TryIt>
      <Stack gap="large">
        <Example onLook={(look) => {
          if (look.theme === PRACTICE) {
            picked.current = true
            meet(0)
          } else if (picked.current) meet(1)
        }} />
        <TheFile />
      </Stack>
    </TryIt>
  )
}
