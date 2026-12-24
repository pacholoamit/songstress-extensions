// #region example
import {
  List, ListItem, Stack, Text, useEffect, useSetting, useStore,
} from 'songstress/ui'
import { changes } from './changes'
import { greetingOf } from './greeting'

export function Example() {
  // Each follows its setting: yours, this device's, the server's.
  const greeting = useSetting<string>('greeting')
  const times = useSetting<number>('times')
  const loud = useSetting<boolean>('loud')
  const explain = useSetting<string>('explain')
  const welcome = useSetting<string>('welcome')
  // The last change client.ts heard, kept from the page's first showing on.
  const heard = useStore(changes, (state) => state.events[0])
  useEffect(() => changes.getState().listen(true), [])
  return (
    <Stack gap="small">
      <Text style="heading">{greetingOf(greeting, times, loud)}</Text>
      <List title="What they hold">
        <ListItem id="greeting" title="Greeting, yours" subtitle={greeting} />
        <ListItem id="times" title="Times to say it, yours"
          subtitle={String(times ?? '')} />
        <ListItem id="loud" title="In capitals, yours"
          subtitle={String(loud ?? false)} />
        <ListItem id="explain" title="How much each lesson says, this device’s"
          subtitle={explain} />
        <ListItem id="welcome" title="A line for every member, the server’s"
          subtitle={welcome || 'Not set'} />
      </List>
      <Text tone="muted">
        {heard ? `Heard: ${heard} changed` : 'No change heard yet'}</Text>
    </Stack>
  )
}
// #endregion
