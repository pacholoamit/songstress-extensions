/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the same hooks, armed for the member by the same
// command (the app's lesson arms them as it opens; a server's page runs no
// effect, so here a press does). What they heard meets the rows: the hooks
// tell this page to draw again (ui.refresh).

import { Button, List, ListItem, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import type { GuidePart } from '../../kit/types'
import type { Heard } from './example'

/** What a mark or a rating is heard as; a play, as "Started". */
const MARKED = /^(Marked|Unmarked|Gave) /

export const guide: GuidePart<Heard[] | undefined> = {
  rows: [0, 1],
  read: (userId) => readKept<Heard[]>('server-hooks', userId),
  met: (heard = []) => [...(heard.some((event) => MARKED.test(event.line)) ? [0] : []), ...(heard.some((event) => event.line.startsWith('Started ')) ? [1] : [])],
  Try: ({ kept = [] }) => (
    <Stack gap="small">
      <Button title="Listen for half an hour" icon="server" onPress={{ type: 'invoke', command: 'server-hooks-arm' }} />
      {kept.length === 0 ? (
        <Text tone="muted">Nothing heard yet. Heart a song or give one stars, in any app of yours.</Text>
      ) : (
        <List title="Heard on the server">
          {kept.map((event, at) => (
            <ListItem key={`heard-${at + 1}`} id={`heard-${at + 1}`} title={event.line} subtitle={`${event.at.slice(11, 19)} UTC`} />
          ))}
        </List>
      )}
    </Stack>
  ),
  walk: [{ press: 'Listen for half an hour' }, { app: 'heart song' }, { expect: 'text', text: 'Marked ' }, { expect: 'done' }],
}
