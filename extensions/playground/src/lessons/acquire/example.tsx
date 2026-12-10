// #region example
import type { Action, WantedSong } from 'songstress/client'
import { Button, Stack, Text } from 'songstress/ui'

// The call server code makes for the song written here: by its title and
// artist, and its album, ISRC or MusicBrainz id when known.
export const callFor = (song: WantedSong) => [
  'const ask = await songstress.library.acquire(',
  `  [${JSON.stringify(song)}],`,
  '  { userId: context.userId })',
].join('\n')

export function Example({ song, onCopy }: {
  song: WantedSong
  // How Playground hears that you copied it.
  onCopy?: () => Action | undefined
}) {
  const copy = (): Action => {
    onCopy?.()
    return { type: 'copy', text: callFor(song) }
  }
  return (
    <Stack gap="small">
      <Text style="code">{callFor(song)}</Text>
      <Button title="Copy the call" icon="copy" onPress={copy} />
    </Stack>
  )
}
// #endregion
