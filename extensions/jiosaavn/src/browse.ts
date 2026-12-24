// JioSaavn's own page in Songstress: its charts, new releases and editors'
// picks in the languages chosen, each opening with its songs and the link
// that keeps it (Songstress follows a playlist by its link).

import { type Block, type CatalogTrack, type DetailScreen, type RenderContext, type Row } from 'songstress/server'
import { fetchAlbum, fetchPlaylist, home, languages, type HomeItem } from './catalogue'

/** How long the page's lists are shown again before JioSaavn is asked anew. */
const KEPT_MS = 30 * 60 * 1000
/** Rows a list block holds. */
const ROWS = 200

/** The parts of JioSaavn's home page shown, by its names for them. */
const PARTS = [
  { part: 'charts', title: 'Top charts' },
  { part: 'new_albums', title: 'New releases' },
  { part: 'top_playlists', title: "Editors' picks" },
  { part: 'new_trending', title: 'Trending now' },
]

interface Home {
  /** The languages it was read in: other ones have another home page. */
  lang: string
  lists: Block[]
  /** When JioSaavn is asked again. */
  until: number
}

/** The home page last read, in memory: the extension has no store of its own. */
let kept: Home | null = null

/** Copies a link, or opens it at JioSaavn. */
function linkMenu(url = ''): Row['menu'] {
  if (!url) return undefined
  return [
    { title: 'Copy link', icon: 'copy', action: { type: 'copy', text: url } },
    { title: 'Open on JioSaavn', icon: 'external', action: { type: 'openUrl', url } },
  ]
}

function homeRow({ kind, item }: HomeItem): Row {
  const row = { type: 'row' as const, id: `${kind}-${item.id}`, title: item.title, menu: linkMenu(item.url) }
  if (kind === 'track') return { ...row, subtitle: item.artists.join(', ') || undefined, icon: 'music' }
  const by = kind === 'album' ? item.artists.join(', ') : item.trackCount && `${item.trackCount} songs`
  return { ...row, subtitle: by || undefined, icon: kind, action: { type: 'navigate', to: { page: 'collection', params: { kind, id: item.id } } } }
}

async function readHome(lang: string): Promise<Home> {
  const holds = await home()
  const lists = PARTS.map(({ part, title }) => ({ type: 'list' as const, title, items: holds(part).slice(0, ROWS).map(homeRow) }))
  return { lang, lists: lists.filter(({ items }) => items.length > 0), until: Date.now() + KEPT_MS }
}

async function homeLists(): Promise<Block[]> {
  const lang = await languages()
  if (kept?.lang !== lang || Date.now() >= kept.until) kept = await readHome(lang)
  return kept.lists
}

/** A page, or what it says when JioSaavn could not be asked. */
async function drawn(children: () => Promise<Block[]>): Promise<DetailScreen> {
  try {
    return { type: 'detail', children: await children() }
  } catch (error) {
    console.log(`JioSaavn was not read: ${error instanceof Error ? error.message : String(error)}`)
    const button = { title: 'Try again', action: { type: 'refresh' as const } }
    return { type: 'detail', children: [{ type: 'empty', title: "JioSaavn can't be reached", text: 'Try again in a moment.', icon: 'warning', button }] }
  }
}

export function browsePage(): Promise<DetailScreen> {
  return drawn(async () => {
    const lists = await homeLists()
    return lists.length > 0 ? lists : [{ type: 'empty', title: 'JioSaavn shows nothing in these languages', text: 'An admin chooses them in its settings.', icon: 'music' }]
  })
}

function songRow({ id, title, artists, url }: CatalogTrack, at: number): Row {
  return { type: 'row', id: `${id}-${at}`, title: `${at + 1}. ${title}`, subtitle: artists.join(', ') || undefined, menu: linkMenu(url) }
}

const count = (songs: unknown[]) => `${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`

/** An album's or a playlist's own part of its page. */
function about(title: string, line: string, url: string | undefined, keep: string): Block[] {
  const words: Block[] = [
    { type: 'text', text: title, style: 'title' },
    { type: 'text', text: line, tone: 'muted' },
  ]
  if (!url) return words
  const buttons: Block[] = [
    { type: 'button', title: 'Copy link', icon: 'copy', emphasis: 'primary', action: { type: 'copy', text: url } },
    { type: 'button', title: 'Open on JioSaavn', icon: 'external', action: { type: 'openUrl', url } },
  ]
  return [...words, { type: 'text', text: keep, style: 'caption', tone: 'muted' }, { type: 'stack', direction: 'horizontal', gap: 'small', children: buttons }]
}

const KEEP = 'To keep it, copy its link and paste it in Playlists, under Import from link.'

/** One album or playlist, with its songs. */
export function collectionPage({ params }: RenderContext): Promise<DetailScreen> {
  const { kind, id = '' } = params
  return drawn(async () => {
    const album = kind === 'album' ? await fetchAlbum(id) : null
    const found = album ?? (kind === 'playlist' ? await fetchPlaylist(id) : null)
    if (!found) return [{ type: 'empty', title: 'This is no longer on JioSaavn', icon: 'music' }]
    const line = [album?.artists.join(', '), count(found.tracks)].filter(Boolean).join(', ')
    const keep = album ? KEEP : `${KEEP} Your copy follows this one as it changes.`
    const songs: Block = { type: 'list', items: found.tracks.slice(0, ROWS).map(songRow), empty: { title: 'No songs here' } }
    return [{ type: 'stack', gap: 'small', children: about(found.title, line, found.url, keep) }, songs]
  })
}
