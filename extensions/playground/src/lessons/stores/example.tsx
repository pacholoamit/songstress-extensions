// #region example
import type { Action } from 'songstress'
import {
  Box, Button, HStack, shallow, Stack, Text, useStore,
} from 'songstress/ui'
import { MOST, queue } from './store'

type Told = { onPress?: (what: 'add' | 'next') => Action | void }

function Playing({ onPress }: Told) {
  // One field picked: it draws again only when the song playing changes.
  const song = useStore(queue, (state) => state.songs[state.at])
  return (
    <Box variant="inset">
      <Text style="heading">{`Playing ${song}`}</Text>
      <Button title="Next" icon="play" onPress={() => {
        queue.getState().next()
        return onPress?.('next')
      }} />
    </Box>
  )
}

function UpNext({ onPress }: Told) {
  // An object picked: shallow compares it field by field.
  const { songs, at } = useStore(queue,
    (state) => ({ songs: state.songs, at: state.at }), shallow)
  return (
    <Box variant="inset">
      <Text>{`Up next: ${songs.slice(at + 1).join(', ') || 'nothing'}`}</Text>
      <HStack gap="small" wrap>
        <Button title={songs.length < MOST ? 'Add a song' : 'The queue is full'}
          icon="add" disabled={songs.length >= MOST} onPress={() => {
            queue.getState().add()
            return onPress?.('add')
          }} />
        <Button title="Start over" emphasis="quiet" onPress={() =>
          queue.setState(queue.getInitialState(), true)} />
      </HStack>
    </Box>
  )
}

export const Example = (told: Told) => (
  <Stack gap="small"><Playing {...told} /><UpNext {...told} /></Stack>
)
// #endregion
