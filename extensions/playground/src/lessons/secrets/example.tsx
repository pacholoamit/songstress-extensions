// #region example
import { songstress, type Action } from 'songstress/client'
import { Button, HStack, Stack, Text, useState } from 'songstress/ui'

// What the server says of the secrets: their lengths (the Server tab).
export interface Lengths {
  token: number
  setting: number
}

const tokenLine = (length: number) => length > 0
  ? `A token of ${length} characters is kept, sealed` : 'No token kept'
const settingLine = (length: number) => length > 0
  ? `Practice secret: ${length} characters` : 'Practice secret: not set'

export function Example({ onAnswer }: {
  onAnswer?: (lengths: Lengths) => Action | void
}) {
  const [lengths, setLengths] = useState<Lengths | null>(null)
  // Each runs on the server, where secrets live; then asks what is there.
  const run = (command?: string) => async () => {
    if (command) await songstress.commands.execute(command)
    const now = await songstress.commands.execute<Lengths>('secrets-ask')
    setLengths(now ?? null)
    return now ? onAnswer?.(now) : undefined
  }
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        <Button title="Keep a token" icon="lock"
          onPress={run('secrets-keep')} />
        <Button title="Ask the server" emphasis="secondary" onPress={run()} />
        <Button title="Forget the token" emphasis="quiet"
          onPress={run('secrets-forget')} />
      </HStack>
      {lengths ? <Text>{tokenLine(lengths.token)}</Text> : null}
      {lengths ? <Text>{settingLine(lengths.setting)}</Text> : null}
    </Stack>
  )
}
// #endregion
