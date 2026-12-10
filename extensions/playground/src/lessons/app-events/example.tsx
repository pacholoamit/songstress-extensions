// #region example
import { List, ListItem, Stack, Switch, Text, useStore } from 'songstress/ui'
import { heard } from './heard'

// What the listeners of client.ts heard while you let them, newest first:
// the page reads it from a store, and draws again when it changes.
export function Example() {
  const { listening, events, listen } = useStore(heard)
  return (
    <Stack gap="medium">
      <Switch label="Hear every page" value={listening}
        onChange={(on) => listen(on)} />
      <Text style="caption" tone="muted">{listening
        ? 'Kept in this app’s memory until you turn it off or close the app'
        : 'Off: nothing is kept'}</Text>
      {events.length === 0 ? (
        <Text key="quiet" tone="muted">Nothing heard yet</Text>
      ) : (
        <List key="heard" title="Heard">
          {events.map((event, at) => (
            <ListItem key={`heard-${events.length - at}`}
              id={`heard-${events.length - at}`}
              title={`${event.hook}: ${event.what}`} />
          ))}
        </List>
      )}
    </Stack>
  )
}
// #endregion
