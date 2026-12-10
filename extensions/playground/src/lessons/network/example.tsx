// #region example
import { songstress, type Action } from 'songstress/client'
import {
  Button, HStack, Stack, Text, TextInput, useState,
} from 'songstress/ui'

export type Asked = 'fetch' | 'sign'

export function Example({ onAnswer }: {
  onAnswer?: (asked: Asked) => Action | void
}) {
  const [fetched, setFetched] = useState('Not fetched yet')
  const [message, setMessage] = useState('Hello')
  const [digest, setDigest] = useState('Not signed yet')
  // Each runs on the server: the helpers and the digests are its own.
  const fetchOne = async () => {
    const name = await songstress.commands.execute<string | null>(
      'network-fetch')
    setFetched(name ? `songstress.app calls its app ${name}`
      : 'The file was not there: nullIfMissing answered null')
    return onAnswer?.('fetch')
  }
  const sign = async () => {
    const hex = await songstress.commands.execute<string>('network-sign',
      { message })
    setDigest(`HMAC-SHA256: ${hex ?? ''}`)
    return onAnswer?.('sign')
  }
  return (
    <Stack gap="small">
      <Button title="Fetch the file" icon="globe" onPress={fetchOne} />
      <Text tone="muted">{fetched}</Text>
      <HStack gap="small" wrap align="end">
        <TextInput label="A message to sign" value={message}
          onChange={setMessage} />
        <Button title="Sign it" icon="key" onPress={sign} />
      </HStack>
      <Text style="code">{digest}</Text>
    </Stack>
  )
}
// #endregion
