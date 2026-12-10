import type { TableCell } from '../../api/ui'
import { component, host, own, slot } from '../runtime/element'
import type { ListItemProps, ListProps, MediaCardProps, ShelfProps, TableProps, TableRow, TreeItemProps, TreeProps } from './types'

// The components of collections: a list, a table, a tree, a shelf and their
// items (design 2.1). An item's parts that are elements (its leading and
// trailing parts, its badge, its menu) are slots of its node.

/** What a `ListItem` and a `TreeItem` say beside their own props. */
const ITEM_PARTS = ['onPress', 'leading', 'trailing', 'badge', 'menu'] as const

/** An item's parts, as slots of its node. */
function itemParts(props: ListItemProps | TreeItemProps): unknown[] {
  return [
    slot('leading', props.leading, { one: true }),
    slot('trailing', props.trailing, { one: true }),
    slot('badge', props.badge, { one: true, uncounted: true }),
    slot('menu', props.menu),
  ]
}

/**
 * Rows, as a block: a `list` node, its rows its children. Its empty state
 * is `emptyTitle`, `emptyText` and `emptyIcon`.
 * @example
 * ```tsx
 * import { List, SongItem } from 'songstress/ui'
 *
 * const songIds = ['s1', 's2', 's3']
 * const recent = (
 *   <List title="Played lately" emptyTitle="Nothing played yet" emptyIcon="music">
 *     {songIds.map((id) => <SongItem key={id} id={id} />)}
 *   </List>
 * )
 * ```
 */
export const List = component<ListProps>((props) => {
  const empty = props.emptyTitle ? { title: props.emptyTitle, text: props.emptyText, icon: props.emptyIcon } : undefined
  return host('list', { ...own(props, 'emptyTitle', 'emptyText', 'emptyIcon'), empty }, slot('items', props.children ?? [], { deeper: true }))
})

/**
 * A row of a `List`: a `row` node, `onPress` its `action`.
 * @example
 * ```tsx
 * import { Badge, List, ListItem } from 'songstress/ui'
 *
 * const stations = (
 *   <List>
 *     <ListItem id="night" title="Night radio" subtitle="Slow songs, after ten" icon="radio" trailing={<Badge>New</Badge>} onPress={{ type: 'navigate', to: { page: 'night' } }} />
 *   </List>
 * )
 * ```
 */
export const ListItem = component<ListItemProps>((props) => host('row', { ...own(props, ...ITEM_PARTS), action: props.onPress }, itemParts(props)))

/** One cell, as the wire has it: a string or a number is a text cell. */
const cellOf = (cell: TableCell | string | number): TableCell => (typeof cell === 'object' ? cell : { type: 'text', text: String(cell) })

/** One row, as the wire has it: `onPress` is its `action`. */
const rowOf = (row: TableRow) => ({ id: row.id, cells: row.cells.map(cellOf), action: row.onPress })

/**
 * Rows of cells under column headings: a `table` node.
 * @example
 * ```tsx
 * import { Table } from 'songstress/ui'
 *
 * const top = (
 *   <Table
 *     columns={[{ id: 'song', title: 'Song' }, { id: 'plays', title: 'Plays', align: 'end' }]}
 *     rows={[{ id: 's1', cells: ['So What', 12] }, { id: 's2', cells: ['Blue in Green', 9] }]}
 *   />
 * )
 * ```
 */
export const Table = component<TableProps>((props) => host('table', { ...own(props, 'rows'), rows: props.rows.map(rowOf) }))

/**
 * Nodes that hold nodes, as a block: a `tree` node, its top nodes its
 * children. A node's `open` is how it stands at first: the app keeps what the
 * person opens and closes, and tells `onExpand`.
 * @example
 * ```tsx
 * import { Tree, TreeItem } from 'songstress/ui'
 *
 * // 2026 stands open at first; a tap closes it, and the handler is told.
 * const years = (
 *   <Tree onExpand={({ id, open }) => console.log(id, open)}>
 *     <TreeItem id="2026" title="2026" open>
 *       <TreeItem id="2026-11" title="November" subtitle="42 plays" />
 *     </TreeItem>
 *   </Tree>
 * )
 * ```
 */
export const Tree = component<TreeProps>((props) => host('tree', own(props), slot('nodes', props.children ?? [], { deeper: true })))

/**
 * A node of a `Tree`: a `node` node, `onPress` its `action`, the nodes
 * under it its children. Children that draw nothing (an empty list, `null`)
 * are none: an `expandable` node whose nodes are not loaded yet still opens.
 * @example
 * ```tsx
 * import { Tree, TreeItem } from 'songstress/ui'
 *
 * // A node whose nodes come later: `expandable`, and the tree's onExpand loads them.
 * const folders = (
 *   <Tree onExpand={{ type: 'refresh' }}>
 *     <TreeItem id="jazz" title="Jazz" icon="folder" expandable />
 *   </Tree>
 * )
 * ```
 */
export const TreeItem = component<TreeItemProps>((props) =>
  host('node', { ...own(props, ...ITEM_PARTS), action: props.onPress }, [...itemParts(props), slot('children', props.children, { deeper: true, some: true })]),
)

/**
 * A row of cards that scrolls sideways: a `shelf` node, its cards its
 * children.
 * @example
 * ```tsx
 * import { MediaCard, Shelf } from 'songstress/ui'
 *
 * const mixes = (
 *   <Shelf title="Mixes">
 *     <MediaCard id="night" title="Night radio" image={{ asset: 'images/night.png' }} onPress={{ type: 'navigate', to: { page: 'night' } }} />
 *     <MediaCard id="morning" title="Morning" image={{ asset: 'images/morning.png' }} onPress={{ type: 'navigate', to: { page: 'morning' } }} />
 *   </Shelf>
 * )
 * ```
 */
export const Shelf = component<ShelfProps>((props) => host('shelf', own(props), slot('items', props.children ?? [])))

/**
 * A card of the extension's own: a `card` node, `onPress` its `action`.
 * @example
 * ```tsx
 * import { MediaCard, Shelf } from 'songstress/ui'
 *
 * const mixes = (
 *   <Shelf title="Mixes">
 *     <MediaCard id="night" title="Night radio" subtitle="Slow songs, after ten" image={{ asset: 'images/night.png' }} onPress={{ type: 'toast', message: 'Starting' }} />
 *   </Shelf>
 * )
 * ```
 */
export const MediaCard = component<MediaCardProps>((props) => host('card', { ...own(props, 'onPress', 'menu'), action: props.onPress }, slot('menu', props.menu)))
