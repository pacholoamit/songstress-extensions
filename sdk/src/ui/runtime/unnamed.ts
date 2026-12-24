// A row, a card, a tree's node or a table's row with no id is drawn by no
// app: every reader leaves it out, the server's and older apps' too (SPEC.md
// section 10, "Rows and cards"). What the log says of it, a line a list:
// which list, which of its rows, and what to add.

type Raw = Record<string, unknown>

/** The rows a log line names one by one; the rest are counted. */
const NAMED_AT_MOST = 3

/** Where each kind of collection holds its rows, and what its kind is called in the log. */
const HOLDERS: Readonly<Record<string, { rows: string; called: string }>> = {
  list: { rows: 'items', called: 'list' },
  shelf: { rows: 'items', called: 'shelf' },
  tree: { rows: 'nodes', called: 'tree' },
  node: { rows: 'children', called: 'tree node' },
  table: { rows: 'rows', called: 'table' },
}

/** The extension's own rows of a list (a table's are every object in it), each named by its `id`. */
const OWN = new Set(['row', 'card', 'node'])

const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)
const textIn = (raw: Raw, key: string): string => (typeof raw[key] === 'string' ? (raw[key] as string) : '')

/** A list as the log names it: its kind, its title or its key, when it has one. */
function listName(called: string, raw: Raw): string {
  const title = textIn(raw, 'title')
  const key = textIn(raw, 'key')
  if (title) return `the ${called} "${title}"`
  return key ? `the ${called} keyed "${key}"` : `a ${called} with no title`
}

/** The places (from 1) of the rows of `rows` that no app draws, each with its title when it has one. */
function unnamedRows(rows: unknown[], table: boolean): { word: string; places: string[] } {
  const places: string[] = []
  let word = table ? 'row' : ''
  rows.forEach((row, at) => {
    if (!isRaw(row) || (!table && !OWN.has(row.type as string)) || textIn(row, 'id') !== '') return
    word ||= row.type as string
    const title = textIn(row, 'title')
    places.push(title ? `${at + 1} ("${title}")` : `${at + 1}`)
  })
  return { word, places }
}

/** Several places, as the log names them: the first few, and how many more. */
function joined(places: string[]): string {
  const shown = places.slice(0, NAMED_AT_MOST)
  const more = places.length - shown.length
  return more > 0 ? `${shown.join(', ')} and ${more} more` : `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`
}

/** The log's line for one list, or none when every row it holds is named. */
function lineFor(list: string, rows: unknown, table: boolean): string | undefined {
  if (!Array.isArray(rows)) return undefined
  const { word, places } = unnamedRows(rows, table)
  if (places.length === 0) return undefined
  if (places.length === 1) return `${list}: ${word} ${places[0]} has no id, so no app draws it: give it an id, a text unique in its list`
  return `${list}: ${word}s ${joined(places)} have no id, so no app draws them: give each an id, a text unique in its list`
}

/** The lines of one node that holds rows: a block's list, or a list screen's or a grid's sections. */
function linesOf(type: string, node: Raw): string[] {
  const holder = HOLDERS[type]
  const own = holder ? [lineFor(listName(holder.called, node), node[holder.rows], type === 'table')] : []
  const sections = (type === 'list' || type === 'grid') && Array.isArray(node.sections) ? node.sections : []
  const inSections = sections.map((section: unknown) => (isRaw(section) ? lineFor(listName(`${type}'s section`, section), section.items, false) : undefined))
  return [...own, ...inSections].filter((line): line is string => line !== undefined)
}

/** Each list in `value` that holds rows no app draws, a line each, in the tree's order. */
function linesIn(value: unknown, lines: string[]): void {
  if (Array.isArray(value)) {
    for (const item of value) linesIn(item, lines)
    return
  }
  if (!isRaw(value)) return
  lines.push(...linesOf(textIn(value, 'type'), value))
  for (const key of Object.keys(value)) linesIn(value[key], lines)
}

/**
 * What the log says of a tree's rows that no app draws: a line for each list
 * holding a row, a card, a tree's node or a table's row with no id.
 * @param nodes - The tree as it was read back.
 */
export function unnamedRowLines(nodes: unknown): string[] {
  const lines: string[] = []
  linesIn(nodes, lines)
  return lines
}
