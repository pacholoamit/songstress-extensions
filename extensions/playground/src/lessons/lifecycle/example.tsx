// #region example
import { songstress, type Action } from 'songstress/client'
import type { LifecycleEvent, UpdateEvent } from 'songstress/client'
import { Button, List, ListItem, Stack, useState } from 'songstress/ui'

// What the server's hooks kept (the Server tab).
export interface Told {
  installed?: LifecycleEvent
  updated?: UpdateEvent
  enabled?: LifecycleEvent
}

const when = (event?: LifecycleEvent) =>
  event ? `${event.version}, ${event.at.slice(0, 10)}` : 'Not told yet'

export function Example({ onRead }: {
  onRead?: (told: Told) => Action | void
}) {
  const [told, setTold] = useState<Told | null>(null)
  const read = async () => {
    const value = (await songstress.commands.execute<Told>(
      'lifecycle-read')) ?? {}
    setTold(value)
    return onRead?.(value)
  }
  return (
    <Stack gap="small">
      <Button title="Ask the server what it was told" icon="server"
        onPress={read} />
      {told ? (
        <List title="Told to Playground">
          <ListItem id="installed" title="Installed"
            subtitle={when(told.installed)} />
          <ListItem id="updated" title="Updated" subtitle={told.updated
            ? `From ${told.updated.previousVersion} to ${when(told.updated)}`
            : 'Not told yet'} />
          <ListItem id="enabled" title="Switched on"
            subtitle={when(told.enabled)} />
        </List>
      ) : null}
    </Stack>
  )
}
// #endregion
