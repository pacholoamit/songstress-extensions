// The live part: eval and fetch tried where this lesson runs, and what came
// back; under them, every limit by group, the SDK's constants printed whole.

import { Segmented, Stack, useEffect, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Tried } from './example'
import { type Group, GROUPS, Limits } from './limits'

const COUNT = ['One', 'Two', 'Three', 'Four', 'All five'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [tried, setTried] = useState<readonly Tried[]>([])
  const [group, setGroup] = useState<Group>('calls')
  const [opened, setOpened] = useState<readonly Group[]>(['calls'])
  useEffect(() => note(0, tried.length === 1 ? 'One of two tried' : ''), [tried.length])
  useEffect(() => note(1, `${COUNT[opened.length - 1]} of five seen`), [opened.length])

  const knobs = (
    <Segmented
      label="Limits"
      options={Object.entries(GROUPS).map(([value, { title }]) => ({ value, title }))}
      value={group}
      onChange={(value) => {
        const next = value as Group
        setGroup(next)
        const now = opened.includes(next) ? opened : [...opened, next]
        setOpened(now)
        return now.length === COUNT.length ? meet(1) : undefined
      }}
    />
  )
  return (
    <Stack gap="medium">
      <TryIt knobs={knobs}>
        <Example
          onTried={(what) => {
            const now = tried.includes(what) ? tried : [...tried, what]
            setTried(now)
            return now.length === 2 ? meet(0) : undefined
          }}
        />
      </TryIt>
      <Limits group={group} />
    </Stack>
  )
}
