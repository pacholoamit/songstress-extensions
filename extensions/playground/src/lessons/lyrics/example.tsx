// #region example
import { type Lyrics, songstress } from 'songstress/client'
import {
  List, ListItem, Text, useAsync, useEffect, usePlayer, useState,
} from 'songstress/ui'

export function Example({ onRead, onSung }: {
  // How Playground hears what was read, and each line sung.
  onRead?: (lyrics: Lyrics | null) => void
  onSung?: () => void
}) {
  // The song playing, kept current by the player's hooks.
  const song = usePlayer()?.song ?? null
  // What the library holds of its lyrics: synced, plain, or null.
  const lyrics = useAsync(async () =>
    (song ? songstress.library.getLyrics(song.id) : null), [song?.id])
  const [sung, setSung] = useState<number | undefined>(undefined)
  useEffect(() => {
    if (!lyrics.loading) onRead?.(lyrics.data ?? null)
  }, [lyrics.data, lyrics.loading])
  useEffect(() => {
    setSung(undefined)
    // Told as each synced line starts, and null between two.
    const heard = songstress.hooks.onLyricsLine((line) => {
      if (line) setSung(line.index)
      if (line) onSung?.()
    })
    return () => heard.dispose()
  }, [song?.id])
  if (!song) return <Text tone="muted">Play a song in Songstress first</Text>
  if (lyrics.loading) return <Text tone="muted">Reading its lyrics</Text>
  if (!lyrics.data) return <Text tone="muted">No lyrics in the library</Text>
  const { synced, lines } = lyrics.data
  // A few lines from the one sung now.
  const from = Math.max(0, (sung ?? 0) - 1)
  return (
    <List title={synced ? `${song.title}, synced` : `${song.title}, plain`}>
      {lines.slice(from, from + 5).map((line, at) => (
        <ListItem key={`line-${from + at}`} id={`line-${from + at}`}
          title={line.text === '' ? '…' : line.text}
          subtitle={synced && from + at === sung ? 'Sung now' : undefined} />
      ))}
    </List>
  )
}
// #endregion
