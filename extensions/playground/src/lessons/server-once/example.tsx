// #region example
import type { Action } from 'songstress'
import { Button, Skeleton, Stack, Text, useStored } from 'songstress/ui'

// What the server's command keeps (the Server tab).
export interface Kept {
  value: boolean
  runs: number
}

const OPEN: Action = {
  type: 'navigate', to: { page: 'server-once' }, present: 'sheet',
}

export function Example({ onOpen }: {
  // How Playground hears the page opened.
  onOpen?: () => void
}) {
  const [kept, , loading] = useStored<Kept | null>('lesson/server-once', null)
  return (
    <Stack gap="small">
      <Button title="Open the server’s page" icon="server" onPress={() => {
        onOpen?.()
        return OPEN
      }} />
      {loading ? <Skeleton shape="text" />
        : <Text tone="muted">{kept
          ? `Runs of the command: ${kept.runs}, the last with ${kept.value}`
          : 'The command has not run yet'}</Text>}
    </Stack>
  )
}
// #endregion
