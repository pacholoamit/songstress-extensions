// The live part: every call and hook of a side with the permission it needs,
// found by what the person types; a press on one says who grants it. Under
// it, what Playground itself asks for, with the reason the member read.

import type { PermissionName } from 'songstress/client'
import { PERMISSIONS } from 'songstress/manifest'
import { Badge, List, ListItem, Section, Segmented, Stack, Text, TextInput, useAsync, useState } from 'songstress/ui'
import manifest from '../../../songstress.json'
import { readGrants } from '../../kit/grants'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Side, type Who } from './example'

/** Which row a kind of grant meets. */
const ROW: Partial<Record<Who, number>> = { nobody: 0, admin: 1, member: 2 }

const STANDS = {
  granted: { text: 'Allowed', tone: 'success' },
  'ask-member': { text: 'Waits for your yes', tone: 'warning' },
  'ask-admin': { text: 'Waits for your admin', tone: 'warning' },
} as const

export function Practice({ meet }: PracticeProps) {
  const [side, setSide] = useState<Side>('client')
  const [query, setQuery] = useState('library')
  // Where each of Playground's permissions stands for you: known from API 0.1.17 (kit/grants.ts).
  const grants = useAsync(() => readGrants(), [])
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
  const asked = Object.entries(manifest.permissions as Record<string, { reason: string }>)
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
        <Text tone="muted">{`${asked.length} of the ${PERMISSIONS.length} permissions, each with the reason you read when asked.`}</Text>
        <List>
          {asked.map(([name, { reason }]) => {
            const stands = grants.data?.[name as PermissionName]
            const badge = stands ? STANDS[stands] : undefined
            return <ListItem id={`asks-${name}`} title={name} subtitle={reason} trailing={badge ? <Badge text={badge.text} tone={badge.tone} /> : undefined} />
          })}
        </List>
      </Section>
    </Stack>
  )
}
