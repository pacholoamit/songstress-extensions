import type { BadgeBlock, IconBlock, ImageBlock, ProgressBlock, SongRow, SpacerBlock, TextBlock } from '../api/index'
import { numberOf, objectOf } from './json'
import { buttonOf, handlerIn, menuOf } from './actions'
import { collectionReaders } from './collections'
import { CONTROLS, iconButton, switchBlock } from './controls'
import {
  capped,
  choice,
  clipped,
  deeper,
  flag,
  fraction,
  imageOf,
  oneOf,
  put,
  putKey,
  putPlaced,
  readEach,
  whole,
  type KnownBlock,
  type Readers,
  type Reading,
} from './read'
import { canvasBlock, coverBlock, emptyBlock, proseBlock, skeletonBlock, spriteBlock } from './media'
import { UI_CAPS as CAPS } from './caps'
import { ALIGNS, EMPHASES, JUSTIFIES, SIZES, SPACES, TONES } from './tokens'
import type {
  DrawnBanner,
  DrawnBlock,
  DrawnButton,
  DrawnCard,
  DrawnCollapsible,
  DrawnLeading,
  DrawnListRow,
  DrawnMediaCard,
  DrawnMenu,
  DrawnNode,
  DrawnRow,
  DrawnSection,
  DrawnShelf,
  DrawnStack,
  DrawnTrailing,
  DrawnTreeItem,
  LibraryItem,
} from './types'

/**
 * The blocks, rows and cards of an extension's tree (SPEC.md section 10),
 * each rebuilt field by field: what the SDK's shape does not name never
 * reaches a screen.
 */

type Raw = Record<string, unknown>

// ── Songstress's own rows and cards, by library id ───────────────────────────

const songOf = (raw: Raw): SongRow | null => {
  const songId = clipped(raw.songId)
  return songId ? { type: 'song', songId } : null
}

const LIBRARY: [string, (raw: Raw) => LibraryItem | null][] = [
  ['song', songOf],
  [
    'album',
    (raw) => {
      const albumId = clipped(raw.albumId)
      return albumId ? { type: 'album', albumId } : null
    },
  ],
  [
    'artist',
    (raw) => {
      const artistId = clipped(raw.artistId)
      return artistId ? { type: 'artist', artistId } : null
    },
  ],
  [
    'playlist',
    (raw) => {
      const playlistId = clipped(raw.playlistId)
      return playlistId ? { type: 'playlist', playlistId } : null
    },
  ],
]

// ── blocks a row's ends hold too ─────────────────────────────────────────────

function badgeOf(raw: Raw): BadgeBlock | null {
  const text = clipped(raw.text, 40)
  if (!text) return null
  const badge: BadgeBlock = { type: 'badge', text }
  put(badge, 'tone', choice(raw.tone, TONES))
  return badge
}

function textBlock(raw: Raw): TextBlock | null {
  const text = clipped(raw.text, CAPS.text)
  if (!text) return null
  const block: TextBlock = { type: 'text', text }
  put(block, 'style', choice(raw.style, ['title', 'heading', 'body', 'caption', 'label', 'code'] as const))
  put(block, 'tone', choice(raw.tone, TONES))
  put(block, 'lines', whole(raw.lines, 1, CAPS.lines))
  return block
}

function iconBlock(raw: Raw): IconBlock | null {
  const name = clipped(raw.name, 40)
  if (!name) return null
  const block: IconBlock = { type: 'icon', name }
  put(block, 'tone', choice(raw.tone, TONES))
  put(block, 'size', choice(raw.size, SIZES))
  return block
}

function imageBlock(raw: Raw): ImageBlock | null {
  const source = imageOf(raw.source)
  if (!source) return null
  const block: ImageBlock = { type: 'image', source, description: clipped(raw.description, 200) }
  put(block, 'shape', choice(raw.shape, ['square', 'wide', 'circle'] as const))
  return block
}

function progressBlock(raw: Raw): ProgressBlock {
  const block: ProgressBlock = { type: 'progress' }
  const value = numberOf(raw.value)
  if (value !== null) block.value = fraction(value)
  put(block, 'label', clipped(raw.label))
  put(block, 'variant', choice(raw.variant, ['bar', 'ring'] as const))
  return block
}

function buttonBlock(raw: Raw, reading: Reading): DrawnButton | null {
  const title = clipped(raw.title)
  if (!title) return null
  const action = handlerIn(raw.action, reading)
  if (!action) return null
  const block: DrawnButton = { type: 'button', title, action }
  put(block, 'icon', clipped(raw.icon, 40))
  put(block, 'style', choice(raw.style, ['primary', 'secondary', 'destructive'] as const))
  put(block, 'emphasis', choice(raw.emphasis, EMPHASES))
  put(block, 'busy', flag(raw.busy))
  put(block, 'disabled', flag(raw.disabled))
  return block
}

/** What stands at a row's start. */
const LEADING: Readers<DrawnLeading> = new Map<string, (raw: Raw, reading: Reading) => DrawnLeading | null>([
  ['icon', iconBlock],
  ['image', imageBlock],
  ['cover', coverBlock],
  ['sprite', spriteBlock],
])

/** What stands at a row's end. */
const TRAILING: Readers<DrawnTrailing> = new Map<string, (raw: Raw, reading: Reading) => DrawnTrailing | null>([
  ['text', textBlock],
  ['badge', badgeOf],
  ['icon', iconBlock],
  ['progress', progressBlock],
  ['switch', switchBlock],
  ['icon-button', iconButton],
  ['button', buttonBlock],
])

// ── rows and cards of the extension's own ────────────────────────────────────

/** What a row and a card share: the picture, what a tap does, the menu. */
function putExtras(node: DrawnListRow | DrawnMediaCard, raw: Raw, reading: Reading): void {
  put(node, 'subtitle', clipped(raw.subtitle, 200))
  put(node, 'image', imageOf(raw.image))
  put(node, 'action', handlerIn(raw.action, reading))
  const menu = menuOf(raw.menu, reading)
  if (menu.length > 0) node.menu = menu
}

function rowOf(raw: Raw, reading: Reading): DrawnListRow | null {
  const id = clipped(raw.id)
  const title = clipped(raw.title)
  if (!id || !title) return null
  const row: DrawnListRow = { type: 'row', id, title }
  putExtras(row, raw, reading)
  put(row, 'icon', clipped(raw.icon, 40))
  put(row, 'badge', badgeOf(objectOf(raw.badge)))
  put(row, 'leading', oneOf(raw.leading, LEADING, reading))
  put(row, 'trailing', oneOf(raw.trailing, TRAILING, reading))
  put(row, 'disabled', flag(raw.disabled))
  return row
}

function cardOf(raw: Raw, reading: Reading): DrawnMediaCard | null {
  const id = clipped(raw.id)
  const title = clipped(raw.title)
  if (!id || !title) return null
  const card: DrawnMediaCard = { type: 'card', id, title }
  putExtras(card, raw, reading)
  return card
}

const ROWS: Readers<DrawnListRow | SongRow> = new Map<string, (raw: Raw, reading: Reading) => DrawnListRow | SongRow | null>([
  ['row', rowOf],
  ['song', songOf],
])

const CARDS: Readers<DrawnMediaCard | LibraryItem> = new Map<string, (raw: Raw, reading: Reading) => DrawnMediaCard | LibraryItem | null>([
  ['card', cardOf],
  ...LIBRARY,
])

/** The rows of a list's section, or of a list block. */
export const rowsOf = (value: unknown, reading: Reading): DrawnRow[] =>
  readEach<DrawnListRow | SongRow>(capped(value, CAPS.items), ROWS, reading, putKey)

/** The cards of a grid's section, or of a shelf. */
export const cardsOf = (value: unknown, reading: Reading, max: number = CAPS.items): DrawnCard[] =>
  readEach<DrawnMediaCard | LibraryItem>(capped(value, max), CARDS, reading, putKey)

// ── a tree's nodes ───────────────────────────────────────────────────────────

/** A row that may hold rows: those under it given now, or that it has some
 * to ask for when it is opened. Children that are an empty list are none
 * given: a lazy node drawn with `children: []` still opens. */
function nodeOf(raw: Raw, reading: Reading): DrawnNode | null {
  const row = rowOf(raw, reading)
  if (!row) return null
  const node: DrawnNode = { ...row, type: 'node' }
  const given = raw.children !== undefined && raw.children !== null && !(Array.isArray(raw.children) && raw.children.length === 0)
  if (given) node.children = nodesOf(raw.children, reading)
  else put(node, 'expandable', flag(raw.expandable))
  put(node, 'open', flag(raw.open))
  return node
}

const NODES: Readers<DrawnNode | SongRow> = new Map<string, (raw: Raw, reading: Reading) => DrawnNode | SongRow | null>([
  ['node', nodeOf],
  ['song', songOf],
])

/** A tree's nodes, or a node's, one level deeper. */
export function nodesOf(value: unknown, reading: Reading): DrawnTreeItem[] {
  return deeper(reading, () => readEach<DrawnNode | SongRow>(capped(value, CAPS.items), NODES, reading, putKey))
}

// ── blocks ───────────────────────────────────────────────────────────────────

function bannerBlock(raw: Raw, reading: Reading): DrawnBanner | null {
  const title = clipped(raw.title)
  if (!title) return null
  const tone = choice(raw.tone, ['info', 'success', 'warning', 'danger'] as const) ?? 'info'
  const block: DrawnBanner = { type: 'banner', tone, title }
  put(block, 'text', clipped(raw.text, CAPS.text))
  put(block, 'button', buttonOf(raw.button, reading))
  return block
}

function spacerBlock(raw: Raw): SpacerBlock {
  const block: SpacerBlock = { type: 'spacer' }
  put(block, 'size', choice(raw.size, SIZES))
  return block
}

function menuBlock(raw: Raw, reading: Reading): DrawnMenu | null {
  const title = clipped(raw.title)
  if (!title) return null
  const items = menuOf(raw.items, reading)
  if (items.length === 0) return null
  const block: DrawnMenu = { type: 'menu', title, items }
  put(block, 'icon', clipped(raw.icon, 40))
  return block
}

function stackBlock(raw: Raw, reading: Reading): DrawnStack {
  const block: DrawnStack = { type: 'stack', children: blocksOf(raw.children, reading) }
  put(block, 'direction', choice(raw.direction, ['vertical', 'horizontal'] as const))
  put(block, 'gap', choice(raw.gap, SPACES))
  put(block, 'padding', choice(raw.padding, SPACES))
  put(block, 'align', choice(raw.align, ALIGNS))
  put(block, 'justify', choice(raw.justify, JUSTIFIES))
  put(block, 'wrap', flag(raw.wrap))
  return block
}

function sectionBlock(raw: Raw, reading: Reading): DrawnSection {
  const block: DrawnSection = { type: 'section', children: blocksOf(raw.children, reading) }
  put(block, 'title', clipped(raw.title))
  put(block, 'footer', clipped(raw.footer, 400))
  return block
}

function collapsibleBlock(raw: Raw, reading: Reading): DrawnCollapsible | null {
  const title = clipped(raw.title)
  if (!title) return null
  const block: DrawnCollapsible = { type: 'collapsible', title, children: blocksOf(raw.children, reading) }
  put(block, 'open', flag(raw.open))
  put(block, 'onChange', handlerIn(raw.onChange, reading))
  return block
}

function shelfBlock(raw: Raw, reading: Reading): DrawnShelf | null {
  const title = clipped(raw.title)
  if (!title) return null
  return { type: 'shelf', title, items: cardsOf(raw.items, reading, CAPS.shelf) }
}

const BLOCKS: Readers<KnownBlock> = new Map<string, (raw: Raw, reading: Reading) => KnownBlock | null>([
  ['stack', stackBlock],
  ['section', sectionBlock],
  ['collapsible', collapsibleBlock],
  ['shelf', shelfBlock],
  ['text', textBlock],
  ['icon', iconBlock],
  ['image', imageBlock],
  ['badge', badgeOf],
  ['progress', progressBlock],
  ['banner', bannerBlock],
  ['divider', () => ({ type: 'divider' })],
  ['spacer', spacerBlock],
  ['button', buttonBlock],
  ['menu', menuBlock],
  ['card', cardOf],
  ...LIBRARY,
  ['prose', proseBlock],
  ['sprite', spriteBlock],
  ['cover', coverBlock],
  ['empty', emptyBlock],
  ['skeleton', skeletonBlock],
  ['canvas', canvasBlock],
  ...CONTROLS,
  ...collectionReaders({ blocks: blocksOf, rows: rowsOf, nodes: nodesOf }),
])

/** What every block may also say. A canvas's width is its own, in points. */
function placed(node: KnownBlock, raw: Raw): void {
  if (node.type !== 'canvas') putPlaced(node, raw)
  else {
    putKey(node, raw)
    put(node, 'grow', flag(raw.grow))
  }
}

/** The blocks a detail page, a section, a panel or a container holds, each
 * with what every block may also say. */
export function blocksOf(value: unknown, reading: Reading): DrawnBlock[] {
  return deeper(reading, () => readEach<KnownBlock>(capped(value, CAPS.items), BLOCKS, reading, placed))
}
