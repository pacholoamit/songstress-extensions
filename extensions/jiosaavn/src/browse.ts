// JioSaavn's own page in Songstress: its charts, new releases and editors'
// picks in the languages chosen. An album or a playlist opens on Songstress's
// own page of it, the one Search opens, with its songs and Add to Library; its
// menu holds the link that keeps a playlist (Songstress follows a playlist by
// its link).

import type { Action, Block, DetailScreen, MenuEntry, RenderContext, Row } from 'songstress/server'
import { home, languages, SOURCE, type HomeItem } from './catalogue'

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

type Kind = 'album' | 'playlist'

interface Home {
  /** The languages it was read in: other ones have another home page. */
  lang: string
  blocks: Block[]
  /** When JioSaavn is asked again. */
  until: number
}

/** The home page last read, in memory: the extension has no store of its own. */
let kept: Home | null = null

/** Opens Songstress's own page of an album or a playlist, which this extension's lookup fills. */
const open = (kind: Kind, id: string): Action => ({ type: 'navigate', to: { catalog: kind, source: SOURCE, id } })

/** Copies a link, or opens it at JioSaavn. */
function linkMenu(url: string | undefined): MenuEntry[] | undefined {
  if (!url) return undefined
  return [
    { title: 'Copy link', icon: 'copy', action: { type: 'copy', text: url } },
    { title: 'Open on JioSaavn', icon: 'external', action: { type: 'openUrl', url } },
  ]
}

/** One thing of the home page. Songstress has no page of a song to open. */
function homeRow({ kind, item }: HomeItem): Row {
  const row = { type: 'row' as const, id: `${kind}-${item.id}`, title: item.title, menu: linkMenu(item.url) }
  if (kind === 'track') return { ...row, subtitle: item.artists.join(', ') || undefined, icon: 'music' }
  const by = kind === 'album' ? item.artists.join(', ') : item.trackCount && `${item.trackCount} ${item.trackCount === 1 ? 'song' : 'songs'}`
  return { ...row, subtitle: by || undefined, icon: kind, action: open(kind, item.id) }
}

/** Add to Library brings in a playlist's songs as they are today: its link is what follows it. */
const FOLLOW: Block = { type: 'text', tone: 'muted', text: 'To follow a playlist as it changes, copy its link from its menu and paste it in Playlists, under Import from link.' }

async function readHome(lang: string): Promise<Home> {
  const holds = await home()
  const parts = PARTS.map(({ part, title }) => ({ title, found: holds(part).slice(0, ROWS) })).filter(({ found }) => found.length > 0)
  const follow = parts.some(({ found }) => found.some(({ kind }) => kind === 'playlist')) ? [FOLLOW] : []
  const lists = parts.map(({ title, found }): Block => ({ type: 'list', title, items: found.map(homeRow) }))
  return { lang, blocks: [...follow, ...lists], until: Date.now() + KEPT_MS }
}

async function homeBlocks(): Promise<Block[]> {
  const lang = await languages()
  if (kept?.lang !== lang || Date.now() >= kept.until) kept = await readHome(lang)
  return kept.blocks
}

const UNREACHABLE: Block = { type: 'empty', title: "JioSaavn can't be reached", text: 'Try again in a moment.', icon: 'warning', button: { title: 'Try again', action: { type: 'refresh' } } }
const NOTHING: Block = { type: 'empty', title: 'JioSaavn shows nothing in these languages', text: 'An admin chooses them in its settings.', icon: 'music' }

export async function browsePage(): Promise<DetailScreen> {
  const blocks = await homeBlocks().catch((error: unknown) => {
    console.log(`JioSaavn was not read: ${error instanceof Error ? error.message : String(error)}`)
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
