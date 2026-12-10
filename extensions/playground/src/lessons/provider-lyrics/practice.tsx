// The live part: the practice lyrics source run in place for a song picked,
// its answer as the server would be handed it. Lyrics found meet the first
// row; a song with none to give, or none known, the second.

import type { LyricsResult, TrackQuery } from 'songstress/client'
import { Button, Select, Stack, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { TRACKS } from '../providers/catalogue'
import { Answer, runInPlace } from '../providers/run'
import type { Ran } from '../providers/server'

/** A song the practice source does not know. */
const UNKNOWN: TrackQuery = { title: 'Unwritten Song', artist: 'Nobody Yet' }

const SONGS: { value: string; title: string; song: TrackQuery }[] = [
  ...TRACKS.map((one) => ({ value: one.id, title: one.title, song: { title: one.title, artist: one.artists[0] ?? '', album: one.album, durationS: one.durationS } })),
  { value: 'unknown', title: 'A song it does not know', song: UNKNOWN },
]

const said = (answer: unknown) => {
  const result = answer as LyricsResult
  if (result.status === 'found') return `${result.synced ? 'Synced' : 'Plain'}: ${result.lines.length} lines`
  return result.status === 'instrumental' ? 'Instrumental: no words to sing' : 'None: the source does not have them'
}

export function Practice({ meet }: PracticeProps) {
  const [picked, setPicked] = useState('c-major')
  const [ran, setRan] = useState<Ran | undefined>(undefined)
  const find = async () => {
    const song = (SONGS.find((one) => one.value === picked) ?? SONGS[0])?.song
    const now = await runInPlace('lyrics', 'find', song)
    setRan(now)
    if (!('answer' in now)) return undefined
    return (now.answer as LyricsResult).status === 'found' ? meet(0) : meet(1)
  }
  const knobs = <Select label="Song" value={picked} options={SONGS.map(({ value, title }) => ({ value, title }))} onChange={setPicked} />
  return (
    <TryIt knobs={knobs}>
      <Stack gap="medium">
        <Button title="Find in place" icon="lyrics" onPress={find} />
        {ran ? <Answer ran={ran} said={said} /> : null}
      </Stack>
    </TryIt>
  )
}
