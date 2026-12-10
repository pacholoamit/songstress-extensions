// The live part: the members of this server by the names they show, read on
// the server, and one of them asked for again by their id. The list read
// meets the first row; one member asked for, the second.

import type { Action } from 'songstress/client'
import { Button, List, ListItem, Stack, Text, useEffect, useStored } from 'songstress/ui'
import { Refused } from '../../kit/Needs'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import type { Read } from './server'

const read = (id?: string): Action => ({ type: 'invoke', command: 'users-read', ...(id === undefined ? {} : { input: { id } }) })

export function Practice({ meet }: PracticeProps) {
  const [kept] = useStored<Read | null>(scratchKey('users'), null)
  useEffect(() => {
    if (kept?.members) meet(0)
    if (kept?.asked) meet(1)
  }, [kept])
  const members = kept?.members ?? []
  return (
    <TryIt>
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
    </TryIt>
  )
}
