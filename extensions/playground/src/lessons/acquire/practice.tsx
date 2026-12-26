// The live part: a song the person wants, and the call that would ask for
// it, to copy. Nothing is asked for: the call brings music onto the server.
// Copying it with a title and an artist meets the row.

import type { WantedSong } from 'songstress/client'
import { TextInput, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet, note }: PracticeProps) {
  const [song, setSong] = useState<WantedSong>({ title: 'So What', artist: 'Miles Davis' })
  const knobs = (
    <>
      <TextInput label="Title" value={song.title} onChange={(title) => setSong((was) => ({ ...was, title }))} />
      <TextInput label="Artist" value={song.artist} onChange={(artist) => setSong((was) => ({ ...was, artist }))} />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Example
        song={song}
        onCopy={() => {
          const whole = song.title.trim() !== '' && song.artist.trim() !== ''
          note(0, whole ? '' : 'A song needs a title and an artist')
          return whole ? meet(0) : undefined
        }}
      />
    </TryIt>
  )
}
