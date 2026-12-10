// The live part: the practice play and download sources run in place for a
// song picked, each answer as the server would be handed it. Nothing plays and
// nothing downloads: the addresses lead nowhere. A track resolved meets the
// first row; a download checked, then located, the second.

import type { DownloadAvailability, DownloadLocation, StreamLocation } from 'songstress/client'
import { Button, HStack, Select, Stack, Text, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { TRACKS } from '../providers/catalogue'
import { Answer, runInPlace } from '../providers/run'
import type { Ran } from '../providers/server'

const QUALITIES = [
  { value: 'lossless', title: 'Lossless' },
  { value: 'high', title: 'High' },
]

const said = (answer: unknown) => {
  if (answer === null) return 'Nothing: the source has no audio for it'
  const one = answer as Partial<StreamLocation & DownloadAvailability & { location: DownloadLocation }>
  if (one.available !== undefined) return one.available ? `Available, as ${one.id}` : 'Not available here'
  if (one.location?.kind === 'segments') return `${one.location.urls.length} ${one.location.container} segments, joined by Songstress`
  const file = one.location ?? one
  return `One ${file.container} file`
}

export function Practice({ meet }: PracticeProps) {
  const [picked, setPicked] = useState('c-major')
  const [quality, setQuality] = useState('lossless')
  const [ran, setRan] = useState<Ran | undefined>(undefined)
  const [found, setFound] = useState<string | undefined>(undefined)
  const track = TRACKS.find((one) => one.id === picked) ?? TRACKS[0]
  const pick = (next: string) => {
    setPicked(next)
    setFound(undefined)
  }
  const resolve = async () => {
    const now = await runInPlace('play', 'resolve', track)
    setRan(now)
    return 'answer' in now && now.answer ? meet(0) : undefined
  }
  const check = async () => {
    const now = await runInPlace('download', 'check', { title: track?.title, artist: track?.artists[0] })
    setRan(now)
    setFound('answer' in now ? (now.answer as DownloadAvailability).id : undefined)
  }
  const locate = async () => {
    const now = await runInPlace('download', 'locate', { id: found, quality })
    setRan(now)
    return 'answer' in now && now.answer ? meet(1) : undefined
  }
  const knobs = (
    <>
      <Select label="Song" value={picked} options={TRACKS.map((one) => ({ value: one.id, title: one.title }))} onChange={pick} />
      <Select label="Quality" value={quality} options={QUALITIES} onChange={setQuality} />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Stack gap="medium">
        <HStack gap="small" wrap>
          <Button title="Where it plays from" icon="play" onPress={resolve} />
          <Button title="Check for a download" icon="download" emphasis="secondary" onPress={check} />
          <Button title="Locate it" icon="folder" emphasis="secondary" disabled={!found} onPress={locate} />
        </HStack>
        {ran ? <Answer ran={ran} said={said} /> : <Text key="nothing" tone="muted">Nothing plays or downloads here: the addresses lead nowhere.</Text>}
      </Stack>
    </TryIt>
  )
}
