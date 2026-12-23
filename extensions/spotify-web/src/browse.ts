// Spotify's own page in Songstress: the songs, albums, radios and charts it
// shows someone it does not know, each album and playlist opening with its
// songs and the link that keeps it (Songstress follows a playlist by its link).

import { KeptValue, parseUrl, type Block, type Card, type CatalogTrack, type DetailScreen, type RenderContext, type Row } from 'songstress/server'
import { fetchAlbum, fetchPlaylist, home, type HomePart } from './catalogue'

/** How long the page is shown again before Spotify is asked anew. */
const KEPT_MS = 30 * 60 * 1000
/** Rows a list block holds. */
const ROWS = 200

const kept = new KeptValue<Block[]>('home')

/** The start of a cover's name at Spotify says its size: 64, 300 or 640. */
const SIZES = { row: 'ab67616d00004851', card: 'ab67616d00001e02', page: 'ab67616d0000b273' }

/** A cover a page may show, at the size it is drawn (a page asks for all of
 * its pictures at once, and one that waits too long stays blank): those on
 * the hosts the manifest names. Spotify keeps the covers it draws for a
 * radio on another. */
function picture(size: keyof typeof SIZES, url = ''): { url: string } | undefined {
  return parseUrl(url)?.host.endsWith('.scdn.co') ? { url: url.replace('ab67616d000082c1', SIZES[size]) } : undefined
}

function songRow({ id, title, artists, coverUrl, url = '' }: CatalogTrack, at: number, pictured: boolean): Row {
  return {
    type: 'row',
    id: `${id}-${at}`,
    title: `${at + 1}. ${title}`,
    subtitle: artists.join(', ') || undefined,
    image: pictured ? picture('row', coverUrl) : undefined,
    menu: [
      { title: 'Copy link', icon: 'copy', action: { type: 'copy', text: url } },
      { title: 'Open on Spotify', icon: 'external', action: { type: 'openUrl', url } },
    ],
  }
}

/** An album or a playlist to open, as a card and as a row take it. */
interface Entry {
  id: string
  title: string
  subtitle?: string
  image?: { url: string }
  action: Card['action']
}

function entry(kind: 'album' | 'playlist', { id, title, coverUrl }: { id: string; title: string; coverUrl?: string }, by?: string): Entry {
  return { id, title, subtitle: by || undefined, image: picture('card', coverUrl), action: { type: 'navigate', to: { page: 'collection', params: { kind, id } } } }
}

/** Entries as a shelf of covers, or as a list where there is none to show. */
function entriesBlock(title: string, icon: 'album' | 'playlist', entries: Entry[]): Block[] {
  if (entries.length === 0) return []
  if (entries.some(({ image }) => image)) return [{ type: 'shelf', title, items: entries.map((one) => ({ type: 'card', ...one })) }]
  return [{ type: 'list', title, items: entries.map((one) => ({ type: 'row', icon, ...one })) }]
}

/** One part of the home page. Its artists are left to Search, which opens
 * them in Songstress. */
function blocksOf({ title, tracks, albums, playlists }: HomePart): Block[] {
  const songs: Block = { type: 'list', title, items: tracks.slice(0, ROWS).map((track, at) => songRow(track, at, true)) }
  return [
    ...entriesBlock(title, 'album', albums.map((album) => entry('album', album, album.artists.join(', ')))),
    ...entriesBlock(title, 'playlist', playlists.map((playlist) => entry('playlist', playlist))),
    ...(tracks.length > 0 ? [songs] : []),
  ]
}

async function readHome(): Promise<{ value: Block[]; until: number }> {
  const blocks = (await home()).flatMap(blocksOf)
  // The shelves first: a list of songs is a long way to scroll past.
  const value = [...blocks.filter(({ type }) => type === 'shelf'), ...blocks.filter(({ type }) => type === 'list')]
  return { value, until: Date.now() + KEPT_MS }
}

const UNREACHABLE: Block = {
  type: 'empty',
  title: "Spotify can't be reached",
  text: 'Try again in a moment.',
  icon: 'warning',
  button: { title: 'Try again', action: { type: 'refresh' } },
}

/** A page of blocks, or of what it says when Spotify could not be asked. */
async function drawn(blocks: () => Promise<Block[]>): Promise<DetailScreen> {
  const children = await blocks().catch((error: unknown) => {
    console.log('Spotify was not read:', error instanceof Error ? error.message : String(error))
    return [UNREACHABLE]
  })
  return { type: 'detail', children }
}

export function browsePage(): Promise<DetailScreen> {
  return drawn(async () => {
    const blocks = await kept.getOr(readHome)
    return blocks.length > 0 ? blocks : [{ type: 'empty', title: 'Spotify shows nothing here today', icon: 'music' }]
  })
}

interface Found {
  title: string
  by?: string
  coverUrl?: string
  url?: string
  tracks: CatalogTrack[]
  /** What keeping it does. */
  keep: string
}

const KEEP = 'To keep it, copy its link and paste it in Playlists, under Import from link.'

async function collection(kind: string | undefined, id: string): Promise<Found | null> {
  if (kind === 'album') {
    const album = await fetchAlbum(id)
    return album && { ...album, by: album.artists.join(', '), keep: KEEP }
  }
  const playlist = kind === 'playlist' ? await fetchPlaylist(id) : null
  return playlist && { ...playlist, by: playlist.owner, keep: `${KEEP} Your copy follows this one as it changes.` }
}

function header({ title, by, coverUrl, url = '', tracks, keep }: Found): Block {
  const cover = picture('page', coverUrl)
  const count = `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`
  const words: Block = {
    type: 'stack',
    gap: 'small',
    grow: true,
    children: [
      { type: 'text', text: title, style: 'title' },
      { type: 'text', text: by ? `${by}, ${count}` : count, tone: 'muted' },
      { type: 'text', text: keep, style: 'caption', tone: 'muted' },
      {
        type: 'stack',
        direction: 'horizontal',
        gap: 'small',
        children: [
          { type: 'button', title: 'Copy link', icon: 'copy', emphasis: 'primary', action: { type: 'copy', text: url } },
          { type: 'button', title: 'Open on Spotify', icon: 'external', action: { type: 'openUrl', url } },
        ],
      },
    ],
  }
  return cover ? { type: 'stack', direction: 'horizontal', align: 'center', gap: 'large', children: [{ type: 'image', source: cover, description: `The cover of ${title}` }, words] } : words
}

/** One album or playlist, with its songs. */
export function collectionPage({ params }: RenderContext): Promise<DetailScreen> {
  return drawn(async () => {
    const found = await collection(params.kind, params.id ?? '')
    if (!found) return [{ type: 'empty', title: 'This is no longer on Spotify', icon: 'music' }]
    const items = found.tracks.slice(0, ROWS).map((track, at) => songRow(track, at, params.kind === 'playlist'))
    return [header(found), { type: 'list', items, empty: { title: 'No songs here' } }]
  })
}
