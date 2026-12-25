// "New on Jellyfin", a shelf on everyone's Home, and the page an album of it
// opens.

import { ProviderFailure, type Block, type CatalogAlbumDetail, type CatalogTrack, type DetailScreen, type PanelContent, type RenderContext, type Row } from 'songstress/server'
import { album, newAlbums } from './library'

const SHELF = 20
/** Rows a list block holds. */
const ROWS = 200

/** Nothing at all when Jellyfin is off or holds no album: Home is no place for another server's trouble. */
export async function newOnJellyfin(): Promise<PanelContent | null> {
  const albums = await newAlbums(SHELF).catch((error: unknown) => {
    console.log(`New on Jellyfin is not shown: ${error instanceof Error ? error.message : 'it failed'}`)
    return []
  })
  if (albums.length === 0) return null
  return {
    children: [
      {
        type: 'shelf',
        // The panel's own heading, from the manifest, says the rest.
        title: 'Albums',
        items: albums.map((one) => ({
          type: 'card',
          id: one.id,
          title: one.title,
          subtitle: one.artists.join(', ') || undefined,
          image: one.coverUrl ? { url: one.coverUrl } : undefined,
          action: { type: 'navigate', to: { page: 'album', params: { id: one.id } } },
        })),
      },
    ],
  }
}

function clock(durationS: number | undefined): string {
  if (!durationS) return ''
  const whole = Math.round(durationS)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** The artists stand under a song only where they are not the album's own. */
function row(one: CatalogTrack, at: number, owner: string): Row {
  const artists = one.artists.join(', ')
  const length = clock(one.durationS)
  return {
    type: 'row',
    id: `${one.id}-${at}`,
    title: `${one.trackNumber ?? at + 1}. ${one.title}`,
    subtitle: artists === owner ? undefined : artists || undefined,
    trailing: length ? { type: 'text', text: length, style: 'caption', tone: 'muted' } : undefined,
  }
}

function blocks(found: CatalogAlbumDetail): Block[] {
  const owner = found.artists.join(', ')
  const songs = `${found.tracks.length} ${found.tracks.length === 1 ? 'song' : 'songs'}`
  const about: Block = {
    type: 'stack',
    gap: 'small',
    grow: true,
    children: [
      { type: 'text', text: found.title, style: 'title' },
      ...(owner ? [{ type: 'text', text: owner } satisfies Block] : []),
      { type: 'text', text: [found.releaseDate?.slice(0, 4), songs].filter(Boolean).join(' · '), style: 'caption', tone: 'muted' },
    ],
  }
  const cover: Block[] = found.coverUrl ? [{ type: 'image', source: { url: found.coverUrl }, description: `The cover of ${found.title}` }] : []
  return [
    { type: 'stack', direction: 'horizontal', align: 'center', gap: 'large', wrap: false, children: [...cover, about] },
    { type: 'list', items: found.tracks.slice(0, ROWS).map((one, at) => row(one, at, owner)), empty: { title: 'No songs in this album' } },
  ]
}

export async function albumPage({ params }: RenderContext): Promise<DetailScreen> {
  try {
    const found = await album(params.id ?? '')
    return { type: 'detail', children: found ? blocks(found) : [{ type: 'empty', title: 'This album is no longer on Jellyfin', icon: 'album' }] }
  } catch (error) {
    if (!(error instanceof ProviderFailure)) throw error
    return { type: 'detail', children: [{ type: 'empty', title: "Jellyfin can't be reached", text: 'Try again in a moment. If it stays this way, ask your admin to test the connection.', icon: 'warning' }] }
  }
}
