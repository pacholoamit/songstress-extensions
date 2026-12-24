import { UI_CAPS } from '../caps'
import { attached, type DocumentNode, type UiDocument } from './document'
import { isValidElement } from './preact'

// The document read back as the wire tree after a commit (design 4.5):
// - an element `s-<type>` is `{ type, ...p }`; `$` (a menu entry, a tab) is
//   `{ ...p }`; `$raw` (a hand-written node) is its `p` as written;
// - a child `$slot` puts its nodes under its `name` (a list, or one node);
//   every other child goes under `children`; a text node is a text block;
// - a function anywhere in `p` is `{ $handler: n }`, and `n` belongs to that
//   node's prop for as long as the node is mounted, so an event from a tree
//   drawn a moment ago reaches the same control's newest function;
// - nothing but JSON and handler references leaves: an element found inside
//   a hand-written object is left out, a bigint or a symbol too.
// The caps are counted as the reader counts them, never more: the reader in
// the app decides, and the runtime's count only spares a post it would refuse.

/** Whether a node of the document is one of the tree's, as the reader counts
 * them: a text that says something, a value, an element; never a part (`$`). */
const countsAsNode = (node: DocumentNode) => (node.nodeType === 3 ? Boolean(node.data) : node.localName !== '$')

/** A read-back over one of `UI_CAPS`. */
export class OverCap extends Error {
  constructor(readonly cap: 'nodes' | 'depth' | 'handlers' | 'bytes' | 'canvases') {
    super(cap)
  }
}

/** Where a function stands: its node, the steps to it in the node's props
 * (a key, or `#<id>` for an item of a list named by its id), and what the
 * node was known by (`ownerOf`) when the id was given. */
export interface HandlerPlace {
  node: DocumentNode
  path: readonly string[]
  owner: string
}

/** What a mount keeps between read-backs: each node's handler ids by path
 * (its steps as JSON, so a key or an id may hold any character) under what
 * the node is known by, and the next id. */
export interface HandlerIds {
  readonly byNode: WeakMap<DocumentNode, { owner: string; ids: Map<string, number> }>
  next: number
}

/** What a node is known by: its own `id` or `key` and each of its parents'.
 * Preact hands a node to the next item of a list without keys when one
 * leaves, so a node known otherwise is another's, and its handlers are named
 * anew: an id the item that left had finds nothing. */
function ownerOf(node: DocumentNode | null): string {
  let owner = ''
  for (; node; node = node.parentNode) {
    const name = node.p?.id ?? node.p?.key
    owner += typeof name === 'string' ? JSON.stringify(name) : '-'
  }
  return owner
}

export const newHandlerIds = (): HandlerIds => ({ byNode: new WeakMap(), next: 0 })

/** How a read-back treats a function: a handler of a mount, or (one pass)
 * left out and counted. */
export type FunctionMode = 'handle' | 'strip'

/** What a read-back found. */
export interface ReadBack {
  nodes: unknown[]
  /** The handlers of this tree, by id. */
  table: Map<number, HandlerPlace>
  /** Functions left out (one pass). */
  stripped: number
  /** A node of vocabulary 3 is in the tree. */
  newer: boolean
  /** An element inside a hand-written object was left out. */
  droppedElement: boolean
}

/** The node types vocabulary 3 added (songstress check dates those no earlier
 * vocabulary named: src/cli/since.json's `nodes`). */
export const VOCABULARY_3: ReadonlySet<string> = new Set([
  'grid', 'box', 'tabs', 'prose', 'sprite', 'cover', 'empty', 'skeleton', 'icon-button', 'switch', 'checkbox', 'slider',
  'select', 'segmented', 'text-field', 'search-field', 'date-picker', 'list', 'table', 'tree', 'play-button', 'card', 'canvas',
])

/** How deep a hand-written object may nest: deeper is no tree (or a loop). */
const MAX_NESTING = 64

class Reader {
  nodes = 0
  handlers = 0
  canvases = 0
  readonly result: ReadBack = { nodes: [], table: new Map(), stripped: 0, newer: false, droppedElement: false }

  constructor(
    readonly ids: HandlerIds,
    readonly mode: FunctionMode,
    readonly capped: boolean,
  ) {}

  /** Counts one of a cap's; over it, the read-back stops. */
  spend(cap: 'nodes' | 'handlers' | 'canvases'): void {
    this[cap] += 1
    if (this.capped && this[cap] > UI_CAPS[cap]) throw new OverCap(cap)
  }

  /** The nodes of one list, at `level` (the root's list is level 1);
   * `counted` false for a list of parts the reader counts as part of the
   * node that holds them (a row's badge): their own nodes are none of the
   * cap's, what stands inside them is. */
  list(parent: DocumentNode, level: number, counted = true): unknown[] {
    if (this.capped && level > UI_CAPS.depth) throw new OverCap('depth')
    const out: unknown[] = []
    for (let child = parent.firstChild; child; child = child.nextSibling) {
      const node = this.node(child, level, counted)
      if (node !== undefined) out.push(node)
    }
    return out
  }

  node(node: DocumentNode, level: number, counted = true): unknown {
    if (counted && countsAsNode(node)) this.spend('nodes')
    if (node.nodeType === 3) return node.data ? { type: 'text', text: node.data } : undefined
    if (node.localName === '$raw') return this.value(node, node.p, [], 0)
    const type = node.localName === '$' ? undefined : node.localName.slice(2)
    if (type && VOCABULARY_3.has(type)) this.result.newer = true
    if (type === 'canvas' && this.mode === 'handle') this.spend('canvases')
    const out: Record<string, unknown> = type ? { type } : {}
    this.props(node, out)
    this.children(node, out, level)
    return out
  }

  props(node: DocumentNode, out: Record<string, unknown>): void {
    const props = node.p ?? {}
    for (const key of Object.keys(props)) {
      const read = this.value(node, props[key], [key], 0)
      if (read !== undefined) out[key] = read
    }
  }

  children(node: DocumentNode, out: Record<string, unknown>, level: number): void {
    let children: unknown[] | undefined
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (child.localName === '$slot') {
        this.slot(child, out, level)
        continue
      }
      if (this.capped && level + 1 > UI_CAPS.depth) throw new OverCap('depth')
      const read = this.node(child, level + 1)
      if (read !== undefined) (children ??= []).push(read)
    }
    if (children) out.children = children
  }

  /** A slot: its nodes under its name, one node or a list; a list the reader
   * counts as a level of depth (`level`) is one here too, and a part it
   * counts as none of the nodes (`uncounted`) is none here, though what
   * stands inside it is; a list that must hold `some` is left out empty. */
  slot(slot: DocumentNode, out: Record<string, unknown>, level: number): void {
    const { name, one, deeper, uncounted, some } = (slot.p ?? {}) as { name: string; one?: boolean; deeper?: boolean; uncounted?: boolean; some?: boolean }
    const list = this.list(slot, deeper ? level + 1 : level, !uncounted)
    if (list.length === 0 && (one || some)) return
    if (one) out[name] = list[0]
    else out[name] = [...((out[name] as unknown[] | undefined) ?? []), ...list]
  }

  /** A value of a node's props, copied: a function is a handler. */
  value(node: DocumentNode, value: unknown, path: readonly string[], nesting: number): unknown {
    if (typeof value === 'function') return this.handler(node, path)
    if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
    if (typeof value !== 'object') return undefined
    if (isValidElement(value)) {
      this.result.droppedElement = true
      return undefined
    }
    if (nesting >= MAX_NESTING) throw new OverCap('depth')
    const json = (value as { toJSON?: () => unknown }).toJSON
    if (typeof json === 'function') return this.value(node, json.call(value), path, nesting + 1)
    if (Array.isArray(value)) return this.items(node, value, path, nesting)
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value)) {
      const read = this.value(node, (value as Record<string, unknown>)[key], [...path, key], nesting + 1)
      if (read !== undefined) out[key] = read
    }
    return out
  }

  /** A list in a node's props: an item that has an id unique in the list is
   * named by it (`rows.#a.action`), so a list sorted again keeps each item's
   * handlers; any other by its place. */
  items(node: DocumentNode, list: unknown[], path: readonly string[], nesting: number): unknown[] {
    const ids = list.map((item) => (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string' ? (item as { id: string }).id : null))
    const seen = new Map<string, number>()
    for (const id of ids) if (id !== null) seen.set(id, (seen.get(id) ?? 0) + 1)
    const out: unknown[] = []
    list.forEach((item, at) => {
      const id = ids[at] ?? null
      const read = this.value(node, item, [...path, id !== null && seen.get(id) === 1 ? `#${id}` : String(at)], nesting + 1)
      if (read !== undefined) out.push(read)
    })
    return out
  }

  handler(node: DocumentNode, path: readonly string[]): unknown {
    if (this.mode === 'strip') {
      this.result.stripped += 1
      return undefined
    }
    this.spend('handlers')
    const owner = ownerOf(node)
    let known = this.ids.byNode.get(node)
    if (known?.owner !== owner) this.ids.byNode.set(node, (known = { owner, ids: new Map() }))
    const named = JSON.stringify(path)
    let id = known.ids.get(named)
    if (id === undefined) {
      id = ++this.ids.next
      known.ids.set(named, id)
    }
    this.result.table.set(id, { node, path, owner })
    return { $handler: id }
  }
}

/**
 * The document read back: its root's nodes as the tree's, the handlers in it
 * by id, and what was left out. `capped` holds it to `UI_CAPS` (a mount);
 * one pass leaves the caps to the reader that reads its answer.
 */
export function readDocument(document: UiDocument, ids: HandlerIds, mode: FunctionMode, capped: boolean): ReadBack {
  const reader = new Reader(ids, mode, capped)
  reader.result.nodes = reader.list(document.root, 1)
  return reader.result
}

/** The function a handler id names now: the newest at its place, while its
 * node is in the tree and known as it was; undefined for a stale id. */
export function handlerAt(table: ReadonlyMap<number, HandlerPlace>, id: number): ((payload: unknown) => unknown) | undefined {
  const place = table.get(id)
  if (!place || !attached(place.node) || ownerOf(place.node) !== place.owner) return undefined
  let value: unknown = place.node.p
  for (const step of place.path) {
    if (value === null || typeof value !== 'object') return undefined
    value = step.startsWith('#') && Array.isArray(value) ? value.find((item: { id?: unknown }) => item?.id === step.slice(1)) : (value as Record<string, unknown>)[step]
  }
  return typeof value === 'function' ? (value as (payload: unknown) => unknown) : undefined
}

/** The screens a hand-written answer may be. */
const SCREENS = new Set(['list', 'grid', 'tree', 'detail', 'form'])

/** The one hand-written object at the root, when the root holds one alone. */
function rawRoot(document: UiDocument, nodes: unknown[]): Record<string, unknown> | null {
  const first = document.root.firstChild
  const alone = first !== null && first.nextSibling === null && first.localName === '$raw'
  return alone && nodes.length === 1 && nodes[0] && typeof nodes[0] === 'object' ? (nodes[0] as Record<string, unknown>) : null
}

/**
 * What a renderer's answer becomes (design 2.1): a page's blocks are a
 * `detail` screen, and a hand-written screen alone at its root is the
 * screen; a panel's blocks are `{ children }`, a hand-written `{ children }`
 * is taken as written, nothing is null; a status item is its one
 * hand-written object, anything else null; an overlay is a panel's shape.
 */
export function shape(kind: 'page' | 'panel' | 'status' | 'overlay', nodes: unknown[], document: UiDocument): unknown {
  const raw = rawRoot(document, nodes)
  if (kind === 'status') return raw
  if (kind === 'page') return raw && SCREENS.has(raw.type as string) ? raw : { type: 'detail', children: nodes }
  if (raw && raw.type === undefined && Array.isArray(raw.children)) return raw
  return nodes.length > 0 ? { children: nodes } : null
}
