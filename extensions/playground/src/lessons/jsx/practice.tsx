// The live part: the greeting, and its one prop as a field under it. A name
// other than the first one meets the row.

import { TextInput, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const FIRST = 'Prince'

export function Practice({ meet }: PracticeProps) {
  const [name, setName] = useState(FIRST)
  const knobs = (
    <TextInput
      label="Name"
      value={name}
      placeholder="A name"
      maxLength={40}
      onChange={(value) => {
        setName(value)
        return value.trim() !== '' && value.trim() !== FIRST ? meet(0) : undefined
      }}
    />
  )
  return (
    <TryIt knobs={knobs} line={propsLine('Greeting', { name })}>
      <Example name={name} />
    </TryIt>
  )
}
