// #region example
import { songstress } from 'songstress/client'
import type {
  Album, Artist, Genre, ListPage, PageOptions, Playlist, Song,
} from 'songstress/client'

export type Kind = 'songs' | 'albums' | 'artists' | 'genres' | 'playlists'
type Item = Song | Album | Artist | Genre | Playlist
type Read = (page: PageOptions) => Promise<ListPage<Item>>

// Client code reads the library as the member signed in, a page at a time:
// its `items`, the `total`, and `nextOffset` while more follow. A sort by
// `playCount` or `starred` would read the member's own, with their yes.
export const LISTS: Record<Kind, Read> = {
  songs: (page) => songstress.library.listSongs(
    { ...page, sort: 'recentlyAdded', order: 'desc' }),
  albums: (page) => songstress.library.listAlbums(
    { ...page, sort: 'year', order: 'desc' }),
  artists: (page) => songstress.library.listArtists(page),
  genres: (page) => songstress.library.listGenres(page),
  // Public playlists; yours too, private ones as well, once you said yes
  // to listening.playlists.
  playlists: (page) => songstress.library.listPlaylists(page),
}

// A genre has no id: its name is one.
export const rowOf = (item: Item) => ({
  id: 'id' in item ? item.id : item.name,
  title: 'title' in item ? item.title : item.name,
})

// The next page, from where the last one ended.
export async function more(kind: Kind, nextOffset: number) {
  const page = await LISTS[kind]({ offset: nextOffset, limit: 5 })
  return { rows: page.items.map(rowOf), total: page.total,
    nextOffset: page.nextOffset }
}
// #endregion
