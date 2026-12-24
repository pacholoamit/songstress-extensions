// #region example
import type { Action } from 'songstress'
import {
  Button, createStoredStore, HStack, Skeleton, Stack, Switch, Text,
  TextInput, useHydrated, useState, useStore, useStored,
} from 'songstress/ui'

// Kept in your part of Playground's store, under "lesson/stored".
export const note = createStoredStore('lesson/stored',
  { text: '', edits: 0, server: null as string | null },
  (set) => ({
    // An updater runs once, where it is called; what changed is sent.
    write: (text: string) => set((was) => ({ text, edits: was.edits + 1 })),
  }))
type Did = 'write' | 'clear'

export function Example({ onDid }: { onDid?: (did: Did) => Action | void }) {
  const [draft, setDraft] = useState('')
  const text = useStore(note, (state) => state.text)
  const edits = useStore(note, (state) => state.edits)
  const server = useStore(note, (state) => state.server)
  // One value of its own, written whole: the later write wins.
  const [pinned, setPinned] = useStored('lesson/stored/pinned', false)
  if (!useHydrated(note)) return <Skeleton shape="row" count={3} />
  return (
    <Stack gap="small">
      <TextInput label="Your note" value={draft} placeholder="Press Return"
        onChange={setDraft} onSubmit={(typed) => {
          note.getState().write(typed)
          return onDid?.('write')
        }} />
      <Text tone="muted">{`Kept: "${text}". Edits: ${edits}`}</Text>
      <Text>{server ?? 'The server has not written here'}</Text>
      <HStack gap="small" wrap>
        <Button title="Change it from the server" icon="server"
          onPress={{ type: 'invoke', command: 'stored-poke' }} />
        <Button title="Clear the server’s line" emphasis="quiet"
          disabled={server === null} onPress={() => {
            note.setState({ server: null }) // null removes the field
            return onDid?.('clear')
          }} />
      </HStack>
      <Switch label="Pinned" value={pinned} onChange={setPinned} />
    </Stack>
  )
}
// #endregion
