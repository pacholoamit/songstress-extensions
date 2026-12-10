// The live part: the practice facts and pictures sources run in place for an
// artist picked, each answer as the server would be handed it. Their releases
// asked meet the first row; a cover asked, the second; a biography, the
// third.

import type { ArtistQuery, CatalogAlbum } from 'songstress/client'
import { Button, HStack, Select, Stack, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { ALBUMS, ARTISTS } from '../providers/catalogue'
import { Answer, runInPlace } from '../providers/run'
import type { Ran } from '../providers/server'

/** An artist as the server names one: their name, and what the library holds of them. */
const queryOf = (name: string): ArtistQuery => ({ name, songs: [], releases: [], isrcs: [] })

const ASKS = [
  { title: 'Their releases', icon: 'album', part: 'metadata', method: 'releases', row: 0 },
  { title: 'A cover', icon: 'image', part: 'artwork', method: 'albumCover', row: 1 },
  { title: 'Their biography', icon: 'info', part: 'artistInfo', method: 'biography', row: 2 },
] as const

type Ask = (typeof ASKS)[number]

const said = (ask: Ask) => (answer: unknown) => {
  if (answer === null) return 'Nothing: the source does not know them'
  if (ask.method === 'releases') {
    const count = (answer as CatalogAlbum[]).length
    return `${count} ${count === 1 ? 'release' : 'releases'}, by the source’s own ids`
  }
  const { credit } = answer as { credit?: { text: string } }
  return credit ? `With a credit: ${credit.text}` : 'Without a credit'
}

export function Practice({ meet }: PracticeProps) {
  const [artist, setArtist] = useState('rooms')
  const [ran, setRan] = useState<{ ask: Ask; ran: Ran } | undefined>(undefined)
  const picked = ARTISTS.find((one) => one.id === artist) ?? ARTISTS[0]
  const ask = (one: Ask) => async () => {
    if (!picked) return undefined
    const args = one.method === 'releases' ? [picked.id] : one.method === 'albumCover' ? [{ artist: picked.name, title: ALBUMS.find((album) => album.artistId === picked.id)?.title ?? '' }] : [queryOf(picked.name)]
    const now = await runInPlace(one.part, one.method, ...args)
    setRan({ ask: one, ran: now })
    return 'answer' in now && now.answer !== null ? meet(one.row) : undefined
  }
  const knobs = <Select label="Artist" value={artist} options={ARTISTS.map((one) => ({ value: one.id, title: one.name }))} onChange={setArtist} />
  return (
    <TryIt knobs={knobs}>
      <Stack gap="medium">
        <HStack gap="small" wrap>
          {ASKS.map((one) => (
            <Button key={one.method} title={one.title} icon={one.icon} emphasis="secondary" onPress={ask(one)} />
          ))}
        </HStack>
        {ran ? <Answer key={ran.ask.method} ran={ran.ran} said={said(ran.ask)} /> : null}
      </Stack>
    </TryIt>
  )
}
