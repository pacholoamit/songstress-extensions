import { type CatalogProvider, ProviderFailure, registerCatalog } from 'songstress/server'
import { ALBUMS, albumOf, ARTISTS, artistOf, SOURCE, TRACKS } from '../providers/catalogue'
import { practiceOnly } from '../providers/source'

// #region example
// What Songstress asks of a catalogue: a search, a thing opened by the
// source's own id, and a link read.
export const catalogue: CatalogProvider = {
  // The text, the types the manifest lists, and one page of each.
  search({ text, types, limit, offset }) {
    // A failure Songstress knows what to do about: search "slow down".
    if (text.trim() === 'slow down') {
      throw new ProviderFailure('rate-limited', { retryAfterS: 30 })
    }
    const page = <Item>(all: readonly Item[], name: (item: Item) => string) =>
      all.filter((item) => name(item).toLowerCase()
        .includes(text.trim().toLowerCase())).slice(offset, offset + limit)
    // A type not asked for is left out.
    return {
      tracks: types.includes('track')
        ? page(TRACKS, (one) => `${one.title} ${one.artists}`) : undefined,
      albums: types.includes('album')
        ? page(ALBUMS, (one) => `${one.title} ${one.artists}`) : undefined,
      artists: types.includes('artist')
        ? page(ARTISTS, (one) => one.name) : undefined,
    }
  },
  // Null when the source has nothing by that id.
  track: (id) => TRACKS.find((one) => one.id === id) ?? null,
  album: (id) => albumOf(id),
  artist: (id) => artistOf(id),
  // A link one of the manifest's patterns claimed.
  async resolve(url, context) {
    const [, type, id = ''] = /\/(track|album|artist)\/([\w-]+)$/
      .exec(url) ?? []
    const track = type === 'track' ? await this.track?.(id, context) : null
    if (track) return { type: 'track', track }
    const album = type === 'album' ? albumOf(id) : null
    if (album) return { type: 'album', album }
    const artist = type === 'artist' ? artistOf(id) : null
    return artist ? { type: 'artist', artist } : null
  },
}

// Registered for real. Playground's source answers only a member who
// turned this lesson on (source.ts, in the Providers lesson).
registerCatalog(SOURCE, practiceOnly('catalogue', catalogue))
// #endregion
