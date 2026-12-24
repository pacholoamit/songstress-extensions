// #region example
import type { Action, FormValues } from 'songstress'
import { Button, Skeleton, Stack, Text, useStored } from 'songstress/ui'

// What the server's command keeps of a form sent (the Server tab).
export interface Sent {
  values: FormValues
  source: string
}

const OPEN: Action = {
  type: 'navigate', to: { page: 'form' }, present: 'sheet',
}

export function Example({ onOpen }: {
  // How Playground hears the form opened.
  onOpen?: () => void
}) {
  const [sent, , loading] = useStored<Sent | null>('lesson/forms', null)
  const lines = Object.entries(sent?.values ?? {})
    .map(([name, value]) => `${name}: ${JSON.stringify(value)}`)
  return (
    <Stack gap="small">
      <Button title="Open the practice form" icon="edit"
        onPress={() => {
          onOpen?.()
          return OPEN
        }} />
      {loading ? <Skeleton shape="text" count={2} />
        : sent ? <Text style="code">{lines.join('\n')}</Text>
          : <Text tone="muted">Nothing sent yet</Text>}
      {sent ? <Text tone="muted">{`Run by a ${sent.source}`}</Text> : null}
    </Stack>
  )
}
// #endregion
