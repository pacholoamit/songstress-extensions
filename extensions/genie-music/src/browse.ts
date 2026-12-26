// Genie Music's own page in Songstress: its charts, its new albums and its
// editors' playlists. Each opens on Songstress's own page of it, the one Search
// opens, with its songs and Add to Library; its menu holds the link that keeps
// a chart or a playlist (Songstress follows a playlist by its link).

import type { Action, Block, DetailScreen, MenuEntry, RenderContext } from 'songstress/server'
import { CHARTS, chartUrl, editorsPlaylists, newAlbums, SOURCE } from './catalogue'

const NAME = 'Genie Music'
/** How long the page's shelves are shown again before Genie is asked anew. */
const KEPT_MS = 30 * 60 * 1000

type Kind = 'album' | 'playlist'

interface Card {
  id: string
  title: string
  by?: string
  coverUrl?: string
  url?: string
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
      albums: albums.map(({ id, title, artists, coverUrl, url }) => ({ id, title, by: artists.join(', '), coverUrl, url })),
      playlists: playlists.map(({ id, title, owner, coverUrl, url }) => ({ id, title, by: owner, coverUrl, url })),
    },
    until: Date.now() + KEPT_MS,
  }
}

/** Opens Songstress's own page of an album, a playlist or a chart, which this extension's lookup fills. */
const open = (kind: Kind, id: string): Action => ({ type: 'navigate', to: { catalog: kind, source: SOURCE, id } })

/** Copies a link, or opens it at Genie. */
function linkMenu(url: string | undefined): MenuEntry[] | undefined {
  if (!url) return undefined
  return [
    { title: 'Copy link', icon: 'copy', action: { type: 'copy', text: url } },
    { title: `Open on ${NAME}`, icon: 'external', action: { type: 'openUrl', url } },
  ]
}

function shelf(title: string, kind: Kind, cards: Card[]): Block[] {
  if (cards.length === 0) return []
  const items = cards.map(({ id, title: name, by, coverUrl, url }) => ({
    type: 'card' as const,
    id,
    title: name,
    subtitle: by || undefined,
    image: coverUrl ? small(coverUrl) : undefined,
    action: open(kind, id),
    menu: linkMenu(url),
  }))
  return [{ type: 'shelf', title, items }]
}

/** What the page says when Genie answers nothing it can show. */
function unreachable(error: unknown): Block {
  console.log(`${NAME} was not read: ${error instanceof Error ? error.message : String(error)}`)
  return { type: 'empty', title: `${NAME} can't be reached`, text: 'Try again in a moment.', icon: 'warning', button: { title: 'Try again', action: { type: 'refresh' } } }
}

/** Add to Library brings in the songs of a chart or a playlist as they are today: its link is what follows it. */
const FOLLOW: Block = { type: 'text', tone: 'muted', text: 'To follow a chart or a playlist as it changes, copy its link from its menu and paste it in Playlists, under Import from link.' }

const CHART_ROWS: Block = {
  type: 'list',
  title: 'Charts',
  items: CHARTS.map((chart) => ({ type: 'row', id: chart.id, title: chart.title, subtitle: 'The first 100 songs', icon: 'chart', action: open('playlist', chart.id), menu: linkMenu(chartUrl(chart)) })),
}

/** The charts are always there to open; the shelves come from Genie. */
export async function browsePage(): Promise<DetailScreen> {
  try {
    if (!kept || Date.now() >= kept.until) kept = await readShelves()
    const { albums, playlists } = kept.value
    return { type: 'detail', children: [FOLLOW, CHART_ROWS, ...shelf('New albums', 'album', albums), ...shelf("Editors' playlists", 'playlist', playlists)] }
  } catch (error) {
    return { type: 'detail', children: [FOLLOW, CHART_ROWS, unreachable(error)] }
  }
}

/** Where an album or a playlist opened before 1.2.0. A link kept from then still opens here, and one press leads on:
 * a page can't open another by itself. */
export function collectionPage({ params }: RenderContext): DetailScreen {
  const kind: Kind = params.kind === 'album' ? 'album' : 'playlist'
  const button = { title: `Open the ${kind}`, action: open(kind, params.id ?? '') }
  return { type: 'detail', children: [{ type: 'empty', title: `This ${kind} has moved`, text: "It opens on Songstress's own page now, with its songs and Add to Library.", icon: kind, button }] }
}
