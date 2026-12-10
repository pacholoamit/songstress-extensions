// The live part: the counter its test mounts, mounted here, and the command
// that runs the test. Three presses in this visit meet the first row, as the
// test presses three times; copying the command, the second.

import { useRef } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const TIMES = 3

export function Practice({ meet, note }: PracticeProps) {
  const pressed = useRef(0)
  const onCount = () => {
    pressed.current += 1
    if (pressed.current >= TIMES) meet(0)
    else note(0, `${pressed.current} of ${TIMES}`)
  }
  return (
    <TryIt>
      <Example onCount={onCount} onCopy={() => meet(1)} />
    </TryIt>
  )
}
