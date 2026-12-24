// #region example
import { songstress } from 'songstress/client'
import {
  AlbumItem, ArtistItem, Button, Callout, Empty, List, PlayButton,
  PlaylistItem, Shelf, Skeleton, SongItem, Stack, useAsync,
} from 'songstress/ui'

// Ids come from the library (library.read), never made up. Client code
// reads two lists at once at most, so these go one by one.
async function readLibrary() {
  const songs = (await songstress.library.listSongs({ limit: 3 })).items
  const albums = (await songstress.library.listAlbums({ limit: 2 })).items
  const artists = (await songstress.library.listArtists({ limit: 2 })).items
  const lists = (await songstress.library.listPlaylists({ limit: 2 })).items
  return { songs, albums, artists, lists }
}

export function Example({ idle }: { idle: boolean }) {
  const read = useAsync(readLibrary, [])
  if (read.error) {
    return <Callout tone="warning" title="The library did not answer"
      buttonTitle="Try again" onPress={() => read.reload()} />
  }
  if (!read.data) return <Skeleton shape="row" count={3} />
  const { songs, albums, artists, lists } = read.data
  const [one] = songs
  if (!one) return <Empty icon="music" title="No songs yet" />
  return (
    <Stack gap="medium">
      <List title="Songs">
        {songs.map(({ id }) => <SongItem key={id} id={id} />)}
      </List>
      <Shelf title="Albums and more">
        {albums.map(({ id }) => <AlbumItem key={id} id={id} />)}
        {artists.map(({ id }) => <ArtistItem key={id} id={id} />)}
        {lists.map(({ id }) => <PlaylistItem key={id} id={id} />)}
      </Shelf>
      <Button title="Play it next" icon="queue"
        onPress={{ type: 'queue', what: { songIds: [one.id] }, next: true }} />
      {/* Play only while nothing plays: it never interrupts. */}
      {idle ? <PlayButton what={{ songIds: songs.map((s) => s.id) }} /> : null}
      {idle ? <Button title="Play the first song" emphasis="quiet"
        onPress={{ type: 'play', what: { songIds: [one.id] } }} /> : null}
    </Stack>
  )
}
// #endregion
