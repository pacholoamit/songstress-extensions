// The live part: every call and hook of a side with the permission it needs,
// found by what the person types; a press on one says who grants it. Under
// it, what Playground itself asks for, with the reason the member read, where
// each stands for them, and the way to what they allow (stands.tsx).

import { PERMISSIONS } from 'songstress/manifest'
import { Section, Segmented, Stack, Text, TextInput, useState } from 'songstress/ui'
import manifest from '../../../songstress.json'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Side, type Who } from './example'
import { Stands } from './stands'

/** Which row a kind of grant meets. */
const ROW: Partial<Record<Who, number>> = { nobody: 0, admin: 1, member: 2 }

export function Practice({ meet }: PracticeProps) {
  const [side, setSide] = useState<Side>('client')
  const [query, setQuery] = useState('library')
  const knobs = (
    <>
      <Segmented
        label="Side"
        options={[
          { value: 'client', title: 'Client' },
          { value: 'server', title: 'Server' },
        ]}
        value={side}
        onChange={(value) => setSide(value as Side)}
      />
      <TextInput label="A call" value={query} placeholder="player, storage, hooks.onPlay" onChange={setQuery} />
    </>
  )
  const asked = manifest.permissions as Record<string, { reason: string }>
  return (
    <Stack gap="medium">
      <TryIt knobs={knobs}>
        <Example
          side={side}
          query={query}
          onPick={(who) => {
            const row = ROW[who]
            return row === undefined ? undefined : meet(row)
          }}
        />
      </TryIt>
      <Section title="What Playground asks for">
        <Text tone="muted">{`${Object.keys(asked).length} of the ${PERMISSIONS.length} permissions, each with the reason you read when asked.`}</Text>
        <Stands asked={asked} />
      </Section>
    </Stack>
  )
}
