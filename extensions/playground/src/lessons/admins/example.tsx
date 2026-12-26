// #region example
import { songstress, type Action } from 'songstress/client'
import { Button, HStack, Stack, Text, useState } from 'songstress/ui'

type Refused = { code?: string, message: string }
// How Playground hears what a run came to: "ran", or the refusal's code.
export type Hear = (command: string, came: string) => Action | undefined

export function Example({ hear }: { hear?: Hear }) {
  const [said, setSaid] = useState('Nothing run yet')
  const run = (command: string) => async () => {
    try {
      // Resolves to the value the handler left.
      const value = await songstress.commands.execute<string>(command)
      setSaid(value ?? 'It left no value')
      return hear?.(command, 'ran')
    } catch (error) {
      // Refused by Songstress: the handler heard nothing.
      const { code = 'failed', message } = error as Refused
      setSaid(`${code}: ${message}`)
      return hear?.(command, code)
    }
  }
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        <Button title="Run the members’ command" emphasis="secondary"
          onPress={run('admins-any')} />
        <Button title="Run the admins’ command" icon="key"
          onPress={run('admins-only')} />
      </HStack>
      <Text tone="muted">{said}</Text>
    </Stack>
  )
}
// #endregion
