import { type ForUser, songstress } from 'songstress/server'
import { isOwnKey } from '../../kit/guards'
import type { Kind } from './example'

/** What opening an item found: its title and a few lines under it. */
export interface Opened {
  title: string
  lines: string[]
}

// #region example
// Server code reads one item by its id, and what it holds.
const { library } = songstress
const titles = (songs: { title: string }[]) =>
  songs.slice(0, 5).map((song) => song.title)

// The page's command (library-open) runs one, for the kind picked.
const OPEN: Record<Kind, (id: string, user: ForUser) =>
  Promise<Opened | null>> = {
  songs: async (id) => {
    const song = await library.getSong(id)
    return song && { title: song.title, lines: [song.artist] }
  },
  albums: async (id) => {
    const album = await library.getAlbum(id)
    return album && { title: album.name,
      lines: titles(await library.getAlbumSongs(id)) }
  },
  artists: async (id) => {
    const artist = await library.getArtist(id)
    return artist && { title: artist.name,
      lines: [`${artist.albumCount ?? 0} albums in the library`] }
  },
  // A member's own playlist, private ones too, needs { userId } and their
  // yes to listening.playlists.
  playlists: async (id, user) => {
    const playlist = await library.getPlaylist(id, user)
    return playlist && { title: playlist.name,
      lines: titles(await library.getPlaylistSongs(id, user)) }
  },
  // A genre's songs are a page of listSongs.
  genres: async (name) => ({ title: name, lines: titles(
    (await library.listSongs({ genre: name, limit: 5 })).items) }),
}

// Songs, albums and artists by text: `limit` is for each kind.
songstress.commands.register<{ text: string }>('library-search',
  async ({ text }) => {
    const found = await library.search(text, { limit: 3 })
    return { value: [...found.songs.map((song) => song.title),
      ...found.albums.map((album) => album.name),
      ...found.artists.map((artist) => artist.name)] }
  })
// #endregion

// A kind of the table's own, never a name every object inherits (`__proto__`).
songstress.commands.register<{ kind: Kind; id: string }>('library-open', async ({ kind, id }, { userId }) => {
  if (!isOwnKey(OPEN, kind)) throw new Error(`library-open has no kind ${String(kind)}`)
  return { value: await OPEN[kind](id, { userId }) }
})
