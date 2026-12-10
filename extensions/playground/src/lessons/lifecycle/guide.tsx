/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: what the lifecycle hooks told the server, kept in
// Playground's own part (server.ts), shown once the member asked. Switching
// Playground off and on is an admin's, in Manage: that row says where it runs.

import type { LifecycleEvent } from 'songstress'
import { songstress } from 'songstress/server'
import { Button, List, ListItem, Stack } from 'songstress/ui'
import { readProgress } from '../../kit/guide/kept'
import { guideDo } from '../../kit/guide/press'
import type { GuidePart } from '../../kit/types'
import type { Told } from './example'

interface Asked {
  readonly told: Told
  readonly asked: boolean
}

const when = (event: LifecycleEvent | undefined) => (event ? `${event.version}, ${event.at.slice(0, 10)}` : 'Not told yet')

export const guide: GuidePart<Asked> = {
  rows: [0],
  read: async (userId) => ({
    told: (await songstress.storage.get<Told>('lesson/lifecycle')) ?? {},
    asked: (await readProgress(userId)).met.lifecycle?.includes(0) ?? false,
  }),
  met: () => [],
  Try: ({ kept: { told, asked } }) => (
    <Stack gap="small">
      <Button title="Ask the server what it was told" icon="server" onPress={guideDo('lifecycle', 'ask')} />
      {asked ? (
        <List title="Told to Playground">
          <ListItem id="installed" title="Installed" subtitle={when(told.installed)} />
          <ListItem id="updated" title="Updated" subtitle={told.updated ? `From ${told.updated.previousVersion} to ${when(told.updated)}` : 'Not told yet'} />
          <ListItem id="enabled" title="Switched on" subtitle={when(told.enabled)} />
        </List>
      ) : null}
    </Stack>
  ),
  presses: { ask: { row: 0, then: () => ({ type: 'refresh' }) } },
  walk: [{ press: 'Ask the server what it was told' }, { expect: 'text', text: 'Switched on' }, { expect: 'done' }],
}
