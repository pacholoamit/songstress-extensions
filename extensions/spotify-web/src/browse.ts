// Spotify's own page in Songstress: the songs, albums, radios and charts it
// shows someone it does not know. An album or a playlist opens on Songstress's
// own page of it, the one Search opens, with its songs and Add to Library; its
// menu holds the link that keeps a playlist (Songstress follows a playlist by
// its link).

import { KeptValue, parseUrl, type Action, type Block, type CatalogTrack, type DetailScreen, type MenuEntry, type RenderContext, type Row } from 'songstress/server'
import { home, SOURCE, type HomePart } from './catalogue'

/** How long the page is shown again before Spotify is asked anew. */
const KEPT_MS = 30 * 60 * 1000
/** Rows a list block holds. */
const ROWS = 200

type Kind = 'album' | 'playlist'

const kept = new KeptValue<Block[]>('home')

/** The start of a cover's name at Spotify says its size: 64 or 300. */
const SIZES = { row: 'ab67616d00004851', card: 'ab67616d00001e02' }

/** A cover a page may show, at the size it is drawn (a page asks for all of
 * its pictures at once, and one that waits too long stays blank): those on
 * the hosts the manifest names. Spotify keeps the covers it draws for a
 * radio on another. */
function picture(size: keyof typeof SIZES, url = ''): { url: string } | undefined {
  return parseUrl(url)?.host.endsWith('.scdn.co') ? { url: url.replace('ab67616d000082c1', SIZES[size]) } : undefined
}

/** Opens Songstress's own page of an album or a playlist, which this extension's lookup fills. */
const open = (kind: Kind, id: string): Action => ({ type: 'navigate', to: { catalog: kind, source: SOURCE, id } })

/** Copies a link, or opens it at Spotify. */
function linkMenu(url: string | undefined): MenuEntry[] | undefined {
  if (!url) return undefined
  return [
    { title: 'Copy link', icon: 'copy', action: { type: 'copy', text: url } },
    { title: 'Open on Spotify', icon: 'external', action: { type: 'openUrl', url } },
  ]
}

/** A song, numbered. Songstress has no page of a song to open. */
function songRow({ id, title, artists, coverUrl, url }: CatalogTrack, at: number): Row {
  return { type: 'row', id: `${id}-${at}`, title: `${at + 1}. ${title}`, subtitle: artists.join(', ') || undefined, image: picture('row', coverUrl), menu: linkMenu(url) }
}

/** An album or a playlist to open, as a card and as a row take it. */
interface Entry {
  id: string
  title: string
  subtitle?: string
  image?: { url: string }
  action: Action
  menu?: MenuEntry[]
}

function entry(kind: Kind, { id, title, coverUrl, url }: { id: string; title: string; coverUrl?: string; url?: string }, by?: string): Entry {
  return { id, title, subtitle: by || undefined, image: picture('card', coverUrl), action: open(kind, id), menu: linkMenu(url) }
}

/** Entries as a shelf of covers, or as a list where there is none to show. */
function entriesBlock(title: string, icon: Kind, entries: Entry[]): Block[] {
  if (entries.length === 0) return []
  if (entries.some(({ image }) => image)) return [{ type: 'shelf', title, items: entries.map((one) => ({ type: 'card', ...one })) }]
  return [{ type: 'list', title, items: entries.map((one) => ({ type: 'row', icon, ...one })) }]
}

/** One part of the home page. Its artists are left to Search, which opens
 * them in Songstress. */
function blocksOf({ title, tracks, albums, playlists }: HomePart): Block[] {
  const songs: Block = { type: 'list', title, items: tracks.slice(0, ROWS).map(songRow) }
  return [
    ...entriesBlock(title, 'album', albums.map((album) => entry('album', album, album.artists.join(', ')))),
    ...entriesBlock(title, 'playlist', playlists.map((playlist) => entry('playlist', playlist))),
    ...(tracks.length > 0 ? [songs] : []),
  ]
}

/** Add to Library brings in a playlist's songs as they are today: its link is what follows it. */
const FOLLOW: Block = { type: 'text', tone: 'muted', text: 'To follow a playlist as it changes, copy its link from its menu and paste it in Playlists, under Import from link.' }

async function readHome(): Promise<{ value: Block[]; until: number }> {
  const parts = await home()
  const blocks = parts.flatMap(blocksOf)
  const follow = parts.some(({ playlists }) => playlists.length > 0) ? [FOLLOW] : []
  // The shelves first: a list of songs is a long way to scroll past.
  const value = [...follow, ...blocks.filter(({ type }) => type === 'shelf'), ...blocks.filter(({ type }) => type === 'list')]
  return { value, until: Date.now() + KEPT_MS }
}

const UNREACHABLE: Block = {
  type: 'empty',
  title: "Spotify can't be reached",
  text: 'Try again in a moment.',
  icon: 'warning',
  button: { title: 'Try again', action: { type: 'refresh' } },
}

const NOTHING: Block = { type: 'empty', title: 'Spotify shows nothing here today', icon: 'music' }

export async function browsePage(): Promise<DetailScreen> {
  const blocks = await kept.getOr(readHome).catch((error: unknown) => {
    console.log('Spotify was not read:', error instanceof Error ? error.message : String(error))
    return [UNREACHABLE]
  })
  return { type: 'detail', children: blocks.length > 0 ? blocks : [NOTHING] }
}

/** Where an album or a playlist opened before 1.2.0. A link kept from then still opens here, and one press leads on:
 * a page can't open another by itself. */
export function collectionPage({ params }: RenderContext): DetailScreen {
  const kind: Kind = params.kind === 'album' ? 'album' : 'playlist'
  const button = { title: `Open the ${kind}`, action: open(kind, params.id ?? '') }
  return { type: 'detail', children: [{ type: 'empty', title: `This ${kind} has moved`, text: "It opens on Songstress's own page now, with its songs and Add to Library.", icon: kind, button }] }
}
