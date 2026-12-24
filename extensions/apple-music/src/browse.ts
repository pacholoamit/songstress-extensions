// Apple Music's own page in Songstress: what is played most in the storefront
// chosen, today in the world's countries and in its cities, each album and
// playlist opening with its songs and the link that keeps it (Songstress
// follows a playlist by its link).

import { KeptValue, type Block, type CatalogAlbumDetail, type CatalogPlaylistDetail, type CatalogTrack, type DetailScreen, type MenuEntry, type RenderContext, type Row } from 'songstress/server'
import { charts, fetchAlbum, fetchPlaylist } from './catalogue'
import { storefront } from './session'

/** How long the charts are shown again before Apple is asked anew. */
const KEPT_MS = 30 * 60 * 1000
/** Rows a list block holds. */
const ROWS = 200

interface Page {
  /** The storefront whose charts these are. */
  front: string
  blocks: Block[]
}

const kept = new KeptValue<Page>('charts')

/** A cover at the size it is drawn, of the many Apple makes: a page asks for
 * all of its pictures at once, and one that waits too long stays blank. */
const cover = (url: string | undefined, px: 100 | 300 | 600) => (url ? { url: url.replace('/1200x1200', `/${px}x${px}`) } : undefined)

interface Item {
  id: string
  title: string
  coverUrl?: string
}

function shelf<T extends Item>(title: string, kind: 'album' | 'playlist', items: T[], by?: (item: T) => string): Block[] {
  if (items.length === 0) return []
  const cards = items.map((item) => ({
    type: 'card' as const,
    id: item.id,
    title: item.title,
    subtitle: by?.(item) || undefined,
    image: cover(item.coverUrl, 300),
    action: { type: 'navigate' as const, to: { page: 'collection', params: { kind, id: item.id } } },
  }))
  return [{ type: 'shelf', title, items: cards }]
}

/** What a link is for, in a row's menu and as an album's buttons. */
const linkEntries = (url: string): MenuEntry[] => [
  { title: 'Copy link', icon: 'copy', action: { type: 'copy', text: url } },
  { title: 'Open on Apple Music', icon: 'external', action: { type: 'openUrl', url } },
]

/** Songs, numbered, with a cover of their own where they are not one album's. */
function songs(tracks: CatalogTrack[], covers: boolean, title?: string): Block {
  const row = ({ id, title: name, artists, coverUrl, url = '' }: CatalogTrack, at: number): Row => ({
    type: 'row',
    id: `${id}-${at}`,
    title: `${at + 1}. ${name}`,
    subtitle: artists.join(', ') || undefined,
    image: covers ? cover(coverUrl, 100) : undefined,
    menu: linkEntries(url),
  })
  return { type: 'list', title, items: tracks.slice(0, ROWS).map(row), empty: { title: 'No songs here' } }
}

async function readCharts(front: string): Promise<{ value: Page; until: number }> {
  const played = await charts()
  const blocks = [
    ...shelf('Top albums', 'album', played.albums, ({ artists }) => artists.join(', ')),
    ...shelf('Daily Top 100', 'playlist', played.daily),
    ...shelf('City charts', 'playlist', played.cities),
    ...shelf('Top playlists', 'playlist', played.playlists),
    ...(played.songs.length > 0 ? [songs(played.songs, true, 'Top songs')] : []),
  ]
  return { value: { front, blocks }, until: Date.now() + KEPT_MS }
}

const failed: Block = { type: 'empty', title: "Apple Music can't be reached", text: 'Try again in a moment.', icon: 'warning', button: { title: 'Try again', action: { type: 'refresh' } } }

async function page(blocks: Promise<Block[]>): Promise<DetailScreen> {
  const children = await blocks.catch((error: unknown) => {
    console.log(`Apple Music was not read: ${error instanceof Error ? error.message : String(error)}`)
    return [failed]
  })
  return { type: 'detail', children }
}

async function chartBlocks(): Promise<Block[]> {
  const front = await storefront()
  if ((await kept.get())?.front !== front) await kept.delete()
  const { blocks } = await kept.getOr(() => readCharts(front))
  return blocks.length > 0 ? blocks : [{ type: 'empty', title: 'Apple Music has no charts for this storefront', text: 'An admin chooses the storefront in its settings.', icon: 'chart' }]
}

export const browsePage = (): Promise<DetailScreen> => page(chartBlocks())

const KEEP = 'To keep it, copy its link and paste it in Playlists, under Import from link.'

function heading(found: CatalogAlbumDetail | CatalogPlaylistDetail): Block {
  const { title, coverUrl, url = '', tracks } = found
  const [by, keep] = 'artists' in found ? [found.artists.join(', '), KEEP] : [found.owner, `${KEEP} Your copy follows this one as it changes.`]
  const line = [by, tracks.length === 1 ? '1 song' : `${tracks.length} songs`].filter(Boolean).join(', ')
  const beside: Block = {
    type: 'stack',
    gap: 'small',
    grow: true,
    children: [
      { type: 'text', style: 'title', text: title },
      { type: 'text', tone: 'muted', text: line },
      { type: 'text', tone: 'muted', style: 'caption', text: keep },
      { type: 'stack', direction: 'horizontal', gap: 'small', children: linkEntries(url).map((entry, at) => ({ type: 'button', emphasis: at === 0 ? 'primary' : undefined, ...entry })) },
    ],
  }
  const front = cover(coverUrl, 600)
  const picture: Block[] = front ? [{ type: 'image', source: front, description: `The cover of ${title}` }] : []
  return { type: 'stack', direction: 'horizontal', align: 'center', gap: 'large', children: [...picture, beside] }
}

async function collectionBlocks({ kind, id = '' }: RenderContext['params']): Promise<Block[]> {
  const found = kind === 'album' ? await fetchAlbum(id) : await fetchPlaylist(id)
  return found ? [heading(found), songs(found.tracks, kind !== 'album')] : [{ type: 'empty', title: 'This is no longer on Apple Music', icon: 'music' }]
}

/** One album or playlist, with its songs. */
export const collectionPage = ({ params }: RenderContext): Promise<DetailScreen> => page(collectionBlocks(params))
