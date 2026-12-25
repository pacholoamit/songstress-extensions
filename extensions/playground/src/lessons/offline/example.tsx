// #region example
import type { Action } from 'songstress/client'
import {
  createStoredStore, Skeleton, Stack, Text, TextInput, useConfirmed,
  useHydrated, useState, useStore,
} from 'songstress/ui'

// Kept on your server, with a copy the app keeps on this device.
export const line = createStoredStore('lesson/offline', { text: '' })

type Props = { onWrite?: () => Action | void }
export function Example({ onWrite }: Props) {
  const [draft, setDraft] = useState('')
  const text = useStore(line, (state) => state.text)
  // False while a change waits on this device; true once it landed.
  const confirmed = useConfirmed(line)
  if (!useHydrated(line)) return <Skeleton shape="row" count={2} />
  return (
    <Stack gap="small">
      <TextInput label="A line to keep" value={draft}
        placeholder="Press Return" onChange={setDraft}
        onSubmit={(typed) => {
          line.setState({ text: typed })
          return onWrite?.()
        }} />
      <Text>{text === '' ? 'Nothing kept yet' : `Kept: ${text}`}</Text>
      {text === '' ? null : (
        <Text tone="muted">{confirmed
          ? 'Saved on your server'
          : 'Saved on this device, not on the server yet'}</Text>
      )}
    </Stack>
  )
}
// #endregion
