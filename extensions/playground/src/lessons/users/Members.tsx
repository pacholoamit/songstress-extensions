// The members as both live parts draw them, the app's (practice.tsx) and the
// guide's (guide.tsx): every handler an action, which runs users-read on the
// server. The list read meets the first row; one member asked for, the second.

import type { Action } from 'songstress'
import { Button, List, ListItem, Stack, Text } from 'songstress/ui'
import { Refused } from '../../kit/Needs'
import type { Read } from './server'

const read = (id?: string): Action => ({ type: 'invoke', command: 'users-read', ...(id === undefined ? {} : { input: { id } }) })

/** The rows what the last read kept meets. */
export const metBy = (kept: Read | null | undefined): number[] => [...(kept?.members ? [0] : []), ...(kept?.asked ? [1] : [])]

export function Members({ kept }: { kept: Read | null | undefined }) {
  const members = kept?.members ?? []
  return (
    <Stack gap="medium">
      {kept?.refused ? <Refused name={kept.refused} /> : null}
      <Button title="List the members" icon="people" onPress={read()} />
      {members.length > 0 ? (
        <List key="members" title={members.length === 1 ? '1 member' : `${members.length} members`}>
          {members.map((member) => (
            <ListItem key={member.id} id={member.id} title={member.name} onPress={read(member.id)} />
          ))}
        </List>
      ) : null}
      {kept?.asked ? <Text key="asked">{`users.get answered: ${kept.asked}`}</Text> : null}
    </Stack>
  )
}
