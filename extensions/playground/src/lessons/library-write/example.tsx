// #region example
import type { Action } from 'songstress/client'
import { Button, HStack, Stack, Text } from 'songstress/ui'
import type { Step, Written } from './server'

// Each press runs the server's command, which writes in your name. The
// words of each button say what it changes, before you press it.
const write = (step: Step): Action =>
  ({ type: 'invoke', command: 'library-write', input: { step } })

export function Example({ written }: { written: Written | null }) {
  const made = written?.id !== undefined
  const songs = written?.songs ?? []
  return (
    <Stack gap="small">
      <Text tone="muted">{made
        ? `“Playground practice”, private: ${songs.length} songs`
        : 'No practice playlist of yours now'}</Text>
      <HStack gap="small" wrap>
        {made ? null : <Button title="Make “Playground practice”"
          icon="playlist" onPress={write('make')} />}
        {made ? <Button title="Add two songs to it" icon="add"
          emphasis="secondary" onPress={write('add')} /> : null}
        {made && songs.length > 1 ? <Button emphasis="secondary"
          title="Move the last song to the top" onPress={write('move')} />
          : null}
        {made ? <Button title="Say where it came from" emphasis="quiet"
          onPress={write('describe')} /> : null}
        {made && songs.length > 0 ? <Button title="Take the top song out"
          emphasis="quiet" onPress={write('remove')} /> : null}
        {/* The way back: deleting it leaves your library as it was. */}
        {made ? <Button title="Delete “Playground practice”" icon="trash"
          emphasis="danger" onPress={write('delete')} /> : null}
      </HStack>
      <Text>{written?.said || 'Nothing written yet'}</Text>
    </Stack>
  )
}
// #endregion
