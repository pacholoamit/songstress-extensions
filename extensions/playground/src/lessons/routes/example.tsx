// #region example
import type { Action } from 'songstress/client'
import {
  Button, Stack, Text, TextInput, useState, useStored,
} from 'songstress/ui'

// Songstress serves an extension's routes under a prefix of its own.
const PREFIX = '/api/songstress/extensions/v1/routes/songstress.playground'

// Signed in as `songstress dev` signs in: your server and your session.
export const commandFor = (name: string) =>
  'curl -H "Authorization: $SONGSTRESS_TOKEN" '
  + `"$SONGSTRESS_SERVER${PREFIX}/hello/${encodeURIComponent(name)}"`

// What the route keeps of its last call (the Server tab).
export interface Heard {
  name: string
  times: number
}

export const heardLine = (heard: Heard | null) =>
  !heard ? 'Nothing has called it yet'
    : `Your terminal called it ${heard.times === 1 ? 'once'
      : `${heard.times} times`}, last as hello, ${heard.name}`

export function Example({ onCopy }: { onCopy?: () => void }) {
  const [name, setName] = useState('')
  const [heard] = useStored<Heard | null>('lesson/routes', null)
  const command = commandFor(name.trim() || 'there')
  const copy = (): Action => {
    onCopy?.()
    return { type: 'copy', text: command }
  }
  return (
    <Stack gap="small">
      <TextInput label="Your name" value={name} placeholder="there"
        onChange={setName} />
      <Text style="code">{command}</Text>
      <Button title="Copy the command" icon="copy" onPress={copy} />
      <Text tone="muted">{heardLine(heard)}</Text>
    </Stack>
  )
}
// #endregion
