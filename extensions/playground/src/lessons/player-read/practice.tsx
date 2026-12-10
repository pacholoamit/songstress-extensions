// The live part: what the player is doing, kept current, and what its hooks
// told, newest first. The person uses Songstress's own controls; Playground
// asks the player nothing. A pause or a skip heard meets the first row; the
// volume or a seek, the second.

import { Button, List, ListItem, Stack, Text, useState } from 'songstress/ui'
import { refusedFor } from '../../kit/grants'
import { Refused } from '../../kit/Needs'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { NowPlaying, stateNow, useHeard } from './example'

export function Practice({ meet }: PracticeProps) {
  const [heard, setHeard] = useState<readonly string[]>([])
  const [read, setRead] = useState<string | undefined>(undefined)
  const [refused, setRefused] = useState(false)
  useHeard((event) => {
    setHeard((was) => [event, ...was].slice(0, 5))
    if (/^on(Pause|TrackChange)\b/.test(event)) meet(0)
    if (/^on(VolumeChange|Seek)\b/.test(event)) meet(1)
  })
  const readNow = async () => {
    try {
      const state = await stateNow()
      setRead(state.song ? `player.getState: ${state.song.title}, ${state.playing ? 'playing' : 'paused'}` : 'player.getState: nothing plays')
    } catch (error) {
      if (refusedFor(error)) setRefused(true)
      else setRead('player.getState: not told, while you listen privately')
    }
  }
  if (refused) {
    return (
      <TryIt>
        <Refused name="listening.read" />
      </TryIt>
    )
  }
  return (
    <TryIt>
      <Stack gap="medium">
        <NowPlaying />
        {heard.length === 0 ? (
          <Text key="quiet" tone="muted">
            Nothing heard yet
          </Text>
        ) : (
          <List key="heard" title="Heard">
            {heard.map((event, at) => (
              <ListItem key={`heard-${heard.length - at}`} id={`heard-${heard.length - at}`} title={event} />
            ))}
          </List>
        )}
        <Button title="Read the state now" icon="refresh" emphasis="secondary" onPress={readNow} />
        {read ? <Text key="read" tone="muted">{read}</Text> : null}
      </Stack>
    </TryIt>
  )
}
