// #region example
import { type JsonValue, songstress } from 'songstress/client'
import { Button, HStack, Stack, Text, useEffect, useState } from 'songstress/ui'

// A message of the server entry's, heard while this component listens. The
// manifest lists onMessage under hooks.client.
export function Example({ onHeard }: { onHeard: () => unknown }) {
  const [heard, setHeard] = useState<JsonValue | null>(null)
  useEffect(() => {
    const listening = songstress.hooks.onMessage(async (message) => {
      setHeard(message)
      onHeard()
      // The live page reads the store: draw it again where it shows.
      await songstress.ui.refresh({ page: 'live' })
    })
    return () => listening.dispose()
  }, [])
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        <Button title="Ask the server to post"
          onPress={{ type: 'invoke', command: 'live-post' }} />
        <Button title="Open the live page" emphasis="secondary" onPress={{
          type: 'navigate', to: { page: 'live' }, present: 'sheet',
        }} />
      </HStack>
      <Text tone="muted">{heard === null ? 'Nothing heard yet'
        : `Heard: ${JSON.stringify(heard)}`}</Text>
    </Stack>
  )
}
// #endregion
