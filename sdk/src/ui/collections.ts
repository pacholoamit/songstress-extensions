import type { TableCell } from '../api/index'
import { listOf, numberOf, objectOf, textOf } from './json'
import { handlerIn } from './actions'
import { UI_CAPS as CAPS } from './caps'
import { capped, choice, clipped, deeper, fraction, isDay, put, spend, type BlockEntries, type Reading } from './read'
import { emptyStateOf } from './media'
import { ALIGNS, SPACES, TONES } from './tokens'
import type {
  DrawnBlock,
  DrawnBox,
  DrawnGridBlock,
  DrawnListBlock,
  DrawnRow,
  DrawnTab,
  DrawnTable,
  DrawnTableRow,
  DrawnTabs,
  DrawnTreeBlock,
  DrawnTreeItem,
} from './types'

/**
 * The readers of the blocks that hold other blocks, rows or nodes
 * (vocabulary 3): a grid, a box, tabs, a list, a table and a tree. They are
 * handed the readers of what they hold (`Kit`, from blocks.ts), so this file
 * and blocks.ts do not import each other.
 */

type Raw = Record<string, unknown>

/** The readers a collection reads what it holds with. */
export interface Kit {
  blocks: (value: unknown, reading: Reading) => DrawnBlock[]
  rows: (value: unknown, reading: Reading) => DrawnRow[]
  nodes: (value: unknown, reading: Reading) => DrawnTreeItem[]
}

const COLUMNS = [2, 3, 4, 5, 6, 'auto'] as const

const gridBlock =
  (kit: Kit) =>
  (raw: Raw, reading: Reading): DrawnGridBlock => {
    const block: DrawnGridBlock = { type: 'grid', children: kit.blocks(raw.children, reading) }
    put(block, 'columns', choice(raw.columns, COLUMNS))
    put(block, 'gap', choice(raw.gap, SPACES))
    put(block, 'padding', choice(raw.padding, SPACES))
    return block
  }

const boxBlock =
  (kit: Kit) =>
  (raw: Raw, reading: Reading): DrawnBox => {
    const block: DrawnBox = { type: 'box', children: kit.blocks(raw.children, reading) }
    put(block, 'variant', choice(raw.variant, ['plain', 'card', 'inset'] as const))
    put(block, 'padding', choice(raw.padding, SPACES))
    put(block, 'gap', choice(raw.gap, SPACES))
    put(block, 'align', choice(raw.align, ALIGNS))
    return block
  }

/** The tabs of a `tabs` block: one whose id or title repeats an earlier
 * tab's is left out before its blocks are read. */
function tabsOf(value: unknown, reading: Reading, kit: Kit): DrawnTab[] {
  const tabs: DrawnTab[] = []
  for (const item of capped(value, CAPS.tabs)) {
    spend(reading)
    const raw = objectOf(item)
    const id = clipped(raw.id, 40)
    const title = clipped(raw.title, 40)
    if (!id || !title || tabs.some((tab) => tab.id === id || tab.title === title)) continue
    const tab: DrawnTab = { id, title, children: kit.blocks(raw.children, reading) }
    put(tab, 'icon', clipped(raw.icon, 40))
    tabs.push(tab)
  }
  return tabs
}

const tabsBlock =
  (kit: Kit) =>
  (raw: Raw, reading: Reading): DrawnTabs | null => {
    const tabs = tabsOf(raw.tabs, reading, kit)
    if (tabs.length < 2) return null
    const block: DrawnTabs = { type: 'tabs', tabs }
    const value = textOf(raw.value)
    if (tabs.some((tab) => tab.id === value)) block.value = value
    put(block, 'onSelect', handlerIn(raw.onSelect, reading))
    return block
  }

const listBlock =
  (kit: Kit) =>
  (raw: Raw, reading: Reading): DrawnListBlock => {
    const block: DrawnListBlock = { type: 'list', items: deeper(reading, () => kit.rows(raw.items, reading)) }
    put(block, 'title', clipped(raw.title))
    put(block, 'empty', emptyStateOf(raw.empty, reading))
    return block
  }

/** An instant as RFC 3339 and JavaScript's own date format both write it:
 * a day, the hour and minute, the seconds and their thousandths if said, and
 * its zone. Its groups are the year, the month, the day, the hour, the
 * minute, the second and the zone's hours and minutes. */
const INSTANT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{3})?)?(?:Z|[+-](\d{2}):(\d{2}))$/

/** Whether `at` is an instant every engine reads alike: of that form, on a
 * real day, the hour 0 to 23, the minute and second 0 to 59. One rule, held
 * by arithmetic in every reader (the server's too), never `Date.parse`'s
 * own, which differs by engine (V8 takes 30 February as 2 March). */
function isInstant(at: string): boolean {
  const parts = INSTANT.exec(at)
  if (!parts) return false
  const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0, zoneHour = 0, zoneMinute = 0] = parts.slice(1).map((part) => Number(part ?? 0))
  return isDay(year, month, day) && hour <= 23 && minute <= 59 && second <= 59 && zoneHour <= 23 && zoneMinute <= 59
}

/** One cell of a table. A cell that does not read is an empty text cell, so
 * the cells after it stay under their own columns. */
function cellOf(value: unknown): TableCell {
  const raw = objectOf(value)
  const tone = choice(raw.tone, TONES)
  if (raw.type === 'text' || raw.type === 'badge') {
    const text = clipped(raw.text, raw.type === 'text' ? CAPS.title : 40)
    return tone ? { type: raw.type, text, tone } : { type: raw.type, text }
  }
  const progress = raw.type === 'progress' ? numberOf(raw.value) : null
  if (progress !== null) return { type: 'progress', value: fraction(progress) }
  const at = raw.type === 'time' ? textOf(raw.at) : ''
  if (isInstant(at)) return { type: 'time', at }
  return { type: 'text', text: '' }
}

/** A table's columns; null when one does not read, since every row's cells
 * stand under them by their place. */
function columnsOf(value: unknown): DrawnTable['columns'] | null {
  const columns: DrawnTable['columns'] = []
  for (const item of capped(value, CAPS.columns)) {
    const raw = objectOf(item)
    const id = clipped(raw.id, 40)
    const title = clipped(raw.title)
    if (!id || !title) return null
    const column: DrawnTable['columns'][number] = { id, title }
    put(column, 'align', choice(raw.align, ['start', 'end'] as const))
    columns.push(column)
  }
  return columns.length > 0 ? columns : null
}

function tableRowsOf(value: unknown, reading: Reading, columns: number): DrawnTableRow[] {
  const rows: DrawnTableRow[] = []
  for (const item of capped(value, CAPS.items)) {
    spend(reading)
    const raw = objectOf(item)
    const id = clipped(raw.id)
    if (!id) continue
    const row: DrawnTableRow = { id, cells: listOf(raw.cells).slice(0, columns).map(cellOf) }
    put(row, 'action', handlerIn(raw.action, reading))
    rows.push(row)
  }
  return rows
}

function tableBlock(raw: Raw, reading: Reading): DrawnTable | null {
  const columns = columnsOf(raw.columns)
  if (!columns) return null
  const block: DrawnTable = { type: 'table', columns, rows: tableRowsOf(raw.rows, reading, columns.length) }
  put(block, 'empty', emptyStateOf(raw.empty, reading))
  return block
}

const treeBlock =
  (kit: Kit) =>
  (raw: Raw, reading: Reading): DrawnTreeBlock => {
    const block: DrawnTreeBlock = { type: 'tree', nodes: kit.nodes(raw.nodes, reading) }
    put(block, 'onExpand', handlerIn(raw.onExpand, reading))
    return block
  }

/** The readers of the collections, by node type, reading what they hold
 * with `kit`. */
export function collectionReaders(kit: Kit): BlockEntries {
  return [
    ['grid', gridBlock(kit)],
    ['box', boxBlock(kit)],
    ['tabs', tabsBlock(kit)],
    ['list', listBlock(kit)],
    ['table', tableBlock],
    ['tree', treeBlock(kit)],
  ]
}
