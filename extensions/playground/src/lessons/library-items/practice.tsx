// The live part: songs, albums, artists and playlists of the member's own
// library, drawn as Songstress draws them. Its queue changing meets the row,
// however the song went in: the button's `queue` action, or Play Next from
// the song's own menu. The player rule: Play shows only once Playground knows
// nothing is in the player, so pressing it never interrupts music.

import { songstress } from 'songstress/client'
import { useEffect, usePlayer } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet, note }: PracticeProps) {
  const player = usePlayer()
  const idle = player !== undefined && player.song === null
  useEffect(() => {
    const heard = songstress.hooks.onQueueChange(() => {
      note(0, 'Your queue changed')
      meet(0)
    })
    return () => heard.dispose()
  }, [])
  return (
    <TryIt>
      <Example idle={idle} />
    </TryIt>
  )
}
