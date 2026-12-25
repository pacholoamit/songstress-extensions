// "New on Jellyfin", a shelf on everyone's Home. A card opens Songstress's own
// page of the album, the one Search opens, with its songs and Add to Library.

import type { PanelContent } from 'songstress/server'
import { newAlbums, SOURCE } from './library'

const SHELF = 20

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
          action: { type: 'navigate', to: { catalog: 'album', source: SOURCE, id: one.id } },
        })),
      },
    ],
  }
}
