// The live part: a colour read for a token as the apps read it. A colour
// accepted in each of the three forms meets the first row; one refused, the
// second.

import { useRef } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Read } from './example'

const FORMS = ['hex', 'rgb', 'hsl']

export function Practice({ meet, note }: PracticeProps) {
  const forms = useRef(new Set<string>())
  const onRead = (read: Read) => {
    if (read.refused) return meet(1)
    if (FORMS.includes(read.form)) forms.current.add(read.form)
    if (forms.current.size === FORMS.length) return meet(0)
    note(0, `${forms.current.size} of ${FORMS.length} forms`)
    return undefined
  }
  return (
    <TryIt>
      <Example onRead={onRead} />
    </TryIt>
  )
}
