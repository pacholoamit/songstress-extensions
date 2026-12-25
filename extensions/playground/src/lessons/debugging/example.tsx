// #region example
import { songstress, type Action } from 'songstress/client'
import { Button, HStack, Stack, Text, useState } from 'songstress/ui'

type Side = 'app' | 'server'
type Props = { onWritten?: (side: Side) => Action | undefined }

export function Example({ onWritten }: Props) {
  const [said, setSaid] = useState<Partial<Record<Side, string>>>({})
  const here = () => {
    // Sent to Playground's log on the server, marked with the kind of app.
    // Never write there what a member plays, types or keeps.
    console.log('A line from the Logs lesson, written in this app')
    const line = 'Written to Playground’s log from this app.'
    setSaid((was) => ({ ...was, app: line }))
    return onWritten?.('app')
  }
  const there = async () => {
    // The server command writes the line, and answers when.
    const at = await songstress.commands.execute('debugging-write')
    const line = `Written to Playground’s log on the server at ${at}.`
    setSaid((was) => ({ ...was, server: line }))
    return onWritten?.('server')
  }
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        <Button title="Write a line here" icon="edit" onPress={here} />
        <Button title="Write a line on the server" icon="server"
          onPress={there} />
      </HStack>
      {said.app ? <Text tone="muted">{said.app}</Text> : null}
      {said.server ? <Text tone="muted">{said.server}</Text> : null}
    </Stack>
  )
}
// #endregion
