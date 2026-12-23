// Genie Music's own page in Songstress: its charts, its new albums and its
// editors' playlists, each opening with its songs and the link that keeps it
// (Songstress follows a playlist by its link).

import { type Block, type CatalogTrack, type DetailScreen, type RenderContext, type Row } from 'songstress/server'
import { album, CHARTS, editorsPlaylists, newAlbums, playlist } from './catalogue'

const NAME = 'Genie Music'
/** How long the page's shelves are shown again before Genie is asked anew. */
const KEPT_MS = 30 * 60 * 1000
/** Rows a list block holds. */
const ROWS = 200

type Kind = 'album' | 'playlist'

interface Card {
  id: string
  title: string
  by?: string
  coverUrl?: string
}

interface Shelves {
  albums: Card[]
  playlists: Card[]
}

/** What Genie last said, in memory: the extension has no store of its own. */
let kept: { value: Shelves; until: number } | null = null

/** A cover at the size a card draws it, which Genie makes of any of its
 * pictures: a page asks for all of its own at once, and one that waits too
 * long stays blank. */
const small = (url: string) => ({ url: `${url}/dims/resize/300x300` })

async function readShelves(): Promise<{ value: Shelves; until: number }> {
  const [albums, playlists] = await Promise.all([newAlbums(), editorsPlaylists()])
  return {
    value: {
      albums: albums.map(({ id, title, artists, coverUrl }) => ({ id, title, by: artists.join(', '), coverUrl })),
      playlists: playlists.map(({ id, title, owner, coverUrl }) => ({ id, title, by: owner, coverUrl })),
    },
    until: Date.now() + KEPT_MS,
  }
}

function open(kind: Kind, id: string): Row['action'] {
  return { type: 'navigate', to: { page: 'collection', params: { kind, id } } }
}

function shelf(title: string, kind: Kind, cards: Card[]): Block[] {
  if (cards.length === 0) return []
  const items = cards.map(({ id, title: name, by, coverUrl }) => ({
    type: 'card' as const,
    id,
    title: name,
    subtitle: by || undefined,
    image: coverUrl ? small(coverUrl) : undefined,
    action: open(kind, id),
  }))
  return [{ type: 'shelf', title, items }]
}

/** What the page says when Genie answers nothing it can show. */
function unreachable(error: unknown): Block {
  console.log(`${NAME} was not read: ${error instanceof Error ? error.message : String(error)}`)
  return { type: 'empty', title: `${NAME} can't be reached`, text: 'Try again in a moment.', icon: 'warning', button: { title: 'Try again', action: { type: 'refresh' } } }
}

/** The charts are always there to open; the shelves come from Genie. */
export async function browsePage(): Promise<DetailScreen> {
  const charts: Block = {
    type: 'list',
    title: 'Charts',
    items: CHARTS.map(({ id, title }) => ({ type: 'row', id, title, subtitle: 'The first 100 songs', icon: 'chart', action: open('playlist', id) })),
  }
  try {
    if (!kept || Date.now() >= kept.until) kept = await readShelves()
    const { albums, playlists } = kept.value
    return { type: 'detail', children: [charts, ...shelf('New albums', 'album', albums), ...shelf("Editors' playlists", 'playlist', playlists)] }
  } catch (error) {
    return { type: 'detail', children: [charts, unreachable(error)] }
  }
}

interface Collection extends Card {
  url?: string
  tracks: CatalogTrack[]
}

async function collection(kind: Kind, id: string): Promise<Collection | null> {
  if (kind === 'playlist') {
    const found = await playlist(id)
    return found && { ...found, by: found.owner }
  }
  const found = await album(id)
  return found && { ...found, by: found.artists.join(', ') }
}

/** The artist stands under a song only where they are not the album's own. */
function row(song: CatalogTrack, at: number, by: string | undefined): Row {
  const artists = song.artists.join(', ')
  const url = song.url ?? ''
  return {
    type: 'row',
    id: `${song.id}-${at}`,
    title: `${at + 1}. ${song.title}`,
    subtitle: artists === by ? undefined : artists || undefined,
    menu: [
      { title: 'Copy link', icon: 'copy', action: { type: 'copy', text: url } },
      { title: `Open on ${NAME}`, icon: 'external', action: { type: 'openUrl', url } },
    ],
  }
}

const KEEP: Record<Kind, string> = {
  album: 'To keep it, copy its link and paste it in Playlists, under Import from link.',
  playlist: 'To keep it, copy its link and paste it in Playlists, under Import from link. Your copy follows this one as it changes.',
}

function buttons(url: string): Block {
  return {
    type: 'stack',
    direction: 'horizontal',
    gap: 'small',
    children: [
      { type: 'button', title: 'Copy link', icon: 'copy', emphasis: 'primary', action: { type: 'copy', text: url } },
      { type: 'button', title: `Open on ${NAME}`, icon: 'external', action: { type: 'openUrl', url } },
    ],
  }
}

function header(kind: Kind, { title, by, coverUrl, url, tracks }: Collection): Block {
  const cover: Block[] = coverUrl ? [{ type: 'image', source: { url: coverUrl }, description: `The cover of ${title}` }] : []
  const lines: Block[] = [
    { type: 'text', text: title, style: 'title' },
    { type: 'text', text: [by, `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`].filter(Boolean).join(', '), tone: 'muted' },
    { type: 'text', text: KEEP[kind], style: 'caption', tone: 'muted' },
    ...(url ? [buttons(url)] : []),
  ]
  return { type: 'stack', direction: 'horizontal', align: 'center', gap: 'large', children: [...cover, { type: 'stack', gap: 'small', grow: true, children: lines }] }
}

/** One album, playlist or chart, with its songs. */
export async function collectionPage({ params }: RenderContext): Promise<DetailScreen> {
  const kind: Kind = params.kind === 'album' ? 'album' : 'playlist'
  try {
    const found = await collection(kind, params.id ?? '')
    if (!found) return { type: 'detail', children: [{ type: 'empty', title: `This ${kind} is no longer on ${NAME}`, icon: kind }] }
    const songs: Block = { type: 'list', items: found.tracks.slice(0, ROWS).map((song, at) => row(song, at, found.by)), empty: { title: 'No songs here' } }
    return { type: 'detail', children: [header(kind, found), songs] }
  } catch (error) {
    return { type: 'detail', children: [unreachable(error)] }
  }
}
