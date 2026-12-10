// The live part: a practice play told to the scrobble source in place, the
// plays it keeps, and songs like it from the radio source in place; then the
// switch that tells the source of the member's real plays. A play kept meets
// the first row; songs like it, the second.

import type { RecommendedTrack, Song } from 'songstress/client'
import { Button, HStack, List, ListItem, Select, Stack, useState, useStored } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { TRACKS } from '../providers/catalogue'
import { Answer, runInPlace, TurnOn } from '../providers/run'
import type { Ran } from '../providers/server'
import { HEARD, type Heard } from './heard'

/** A practice track as a song of the library would be handed over. */
const songOf = (id: string): Song | undefined => {
  const one = TRACKS.find((track) => track.id === id)
  return one && { id: one.id, title: one.title, artist: one.artists[0] ?? '', album: one.album, durationS: one.durationS }
}

const likeIt = (answer: unknown) => {
  const count = (answer as RecommendedTrack[]).length
  return `${count} ${count === 1 ? 'song' : 'songs'} like it, by name and score`
}

export function Practice({ meet }: PracticeProps) {
  const [picked, setPicked] = useState('c-major')
  const [heard] = useStored<readonly Heard[]>(HEARD, [])
  const [ran, setRan] = useState<Ran | undefined>(undefined)
  const song = songOf(picked)
  const tell = async () => {
    const now = await runInPlace('scrobble', 'scrobble', { song, playedAt: new Date().toISOString() })
    setRan('failure' in now ? now : undefined)
    return 'answer' in now ? meet(0) : undefined
  }
  const like = async () => {
    const now = await runInPlace('recommend', 'similarTracks', { title: song?.title, artist: song?.artist }, 3)
    setRan(now)
    return 'answer' in now ? meet(1) : undefined
  }
  const knobs = <Select label="Song" value={picked} options={TRACKS.map((one) => ({ value: one.id, title: one.title }))} onChange={setPicked} />
  return (
    <TryIt knobs={knobs}>
      <Stack gap="large">
        <HStack gap="small" wrap>
          <Button title="Scrobble in place" icon="headphones" onPress={tell} />
          <Button title="Songs like it" icon="radio" emphasis="secondary" onPress={like} />
        </HStack>
        {ran ? <Answer ran={ran} said={likeIt} /> : null}
        <List title={`Plays the source keeps for you: ${heard.length}`} emptyTitle="None yet">
          {heard.map((play, at) => (
            <ListItem key={`${at}-${play.title}`} id={`play-${at}`} title={play.title} subtitle={play.artist} />
          ))}
        </List>
        <TurnOn
          lesson="provider-scrobble"
          label="Tell it of my real plays"
          text="Each song you finish in Songstress is told to Playground practice, which keeps the last five here, for you alone. Your own scrobbling elsewhere goes on as before. Turn this off, or press Do it again, to stop."
        />
      </Stack>
    </TryIt>
  )
}
