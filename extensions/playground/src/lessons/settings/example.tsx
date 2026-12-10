// #region example
import { songstress } from 'songstress/client'
import {
  List, ListItem, Stack, Text, useEffect, useSetting, useState,
} from 'songstress/ui'
import { greetingOf } from './greeting'

export function Example({ onChange }: {
  // How Playground hears a setting change.
  onChange?: (key: string) => void
}) {
  // Each follows its setting: yours, this device's, the server's.
  const greeting = useSetting<string>('greeting')
  const times = useSetting<number>('times')
  const loud = useSetting<boolean>('loud')
  const explain = useSetting<string>('explain')
  const welcome = useSetting<string>('welcome')
  const [heard, setHeard] = useState('No change heard yet')
  useEffect(() => {
    // Told of each change while this code runs.
    const told = songstress.settings.onChange((change) => {
      setHeard(`Heard: ${change.key} changed`)
      onChange?.(change.key)
    })
    return () => told.dispose()
  }, [])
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
      <Text tone="muted">{heard}</Text>
    </Stack>
  )
}
// #endregion
