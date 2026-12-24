// #region example
import { songstress, type Action } from 'songstress/client'
import { Button, HStack, List, ListItem, Stack, useState } from 'songstress/ui'
// Three calls Songstress refuses, each for a reason of its own.
export const CALLS = {
  // A badge is a count from 1: -1 is a wrong argument.
  'Ask for a badge of -1': () =>
    songstress.ui.sidebar.setBadge('playground', -1),
  // Playground's manifest names no such host.
  'Fetch from a host not named': () =>
    songstress.net.fetch('https://example.invalid/'),
  // Code writes a file of 512 KiB at most.
  'Write a file of 513 KiB': () =>
    songstress.storage.files.write('errors.txt', { text: 'x'.repeat(525_312) }),
}
type Refused = { code?: string, message: string }
type Props = { onRefused?: (code: string) => Action | undefined }

export function Example({ onRefused }: Props) {
  const [seen, setSeen] = useState<Readonly<Record<string, string>>>({})
  const call = (title: string) => async () => {
    try {
      await CALLS[title as keyof typeof CALLS]()
    } catch (error) {
      // A refusal crosses the sandbox as data: read its code,
      // since `error instanceof SongstressError` is false there.
      const { code = 'failed', message } = error as Refused
      setSeen((was) => ({ ...was, [code]: message }))
      return onRefused?.(code)
    }
  }
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        {Object.keys(CALLS).map((title) => (
          <Button title={title} emphasis="secondary" onPress={call(title)} />
        ))}
      </HStack>
      <List emptyTitle="Nothing refused yet">
        {Object.entries(seen).map(([code, message]) => (
          <ListItem id={code} title={code} subtitle={message} />
        ))}
      </List>
    </Stack>
  )
}
// #endregion
