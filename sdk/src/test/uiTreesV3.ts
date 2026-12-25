// The trees of vocabulary 3 every reader of declared interface is held to,
// written against this package's own types, so a shape that changes fails
// here when it compiles. uiTrees.test.ts keeps each as a file of
// testdata/ui-v3/, which the SDK's reader (src/ui/tree.test.ts), the Go
// server's (apps/pocketbase/internal/extensions), the web's and the phones'
// each read in place. A file names the readers it holds (`readers`): what
// each of them reads of a tree there must be the tree itself. handlers.json
// and canvas.json are trees as a mounted client page posts them, with
// functions as `{ "$handler": n }`: the server never meets one, and its reader
// drops every handler reference, with the node that needs one.
// refused.json holds what each reader keeps of trees it must not keep whole.

import { fileURLToPath } from 'node:url'
import type {
  Action,
  Block,
  ButtonBlock,
  DetailScreen,
  ListScreen,
  PanelContent,
  Row,
  StackBlock,
  TextBlock,
  TreeNode,
  TreeScreen,
} from '../api/ui'
import { ALIGNS, EMPHASES, JUSTIFIES, SPACES } from '../ui/tokens'
import type { AssetSize, DrawnDetail, DrawnPanel, DrawnStatus, Refusal } from '../ui/types'

export const UI_V3_DIR = fileURLToPath(new URL('../../testdata/ui-v3/', import.meta.url))

/** Which readers a file holds to its trees. */
type Reader = 'apps' | 'server'

/** One file of trees. */
interface TreesFile {
  kind: 'page' | 'panel' | 'overlay' | 'status'
  readers: Reader[]
  assets?: AssetSize[]
  trees: unknown[]
}

/** One tree a reader must not keep whole, and what each keeps of it. */
interface RefusedCase {
  name: string
  kind: 'page' | 'overlay'
  /** The package's images the case is read with; left out, none. */
  assets?: AssetSize[]
  tree: unknown
  apps: DrawnDetail | DrawnPanel | Refusal
  server: DrawnDetail | DrawnPanel | Refusal
}

const text = (words: string): TextBlock => ({ type: 'text', text: words })
const invoke = (command: string, input?: unknown): Action => (input === undefined ? { type: 'invoke', command } : { type: 'invoke', command, input })
const detail = (children: Block[]): DetailScreen => ({ type: 'detail', children })

// ── layout.json ──────────────────────────────────────────────────────────────

const stacks = SPACES.map(
  (gap, at): StackBlock => ({
    type: 'stack',
    key: `stack-${gap}`,
    gap,
    padding: SPACES[(at + 1) % SPACES.length],
    align: ALIGNS[at % ALIGNS.length],
    justify: JUSTIFIES[at % JUSTIFIES.length],
    children: [text(`Gap ${gap}`), text('Beside it')],
  }),
)

const layout = detail([
  ...stacks,
  {
    type: 'stack',
    direction: 'horizontal',
    wrap: false,
    gap: 'small',
    align: 'center',
    children: [{ type: 'text', text: 'Takes the room', grow: true }, { type: 'badge', text: 'New', width: 'hug' }],
  },
  { type: 'grid', columns: 'auto', children: [text('One'), text('Two'), text('Three')] },
  { type: 'grid', columns: 3, gap: 'large', padding: 'small', children: [text('A'), text('B'), text('C'), text('D')] },
  { type: 'box', children: [text('Plain')] },
  { type: 'box', variant: 'card', padding: 'large', gap: 'small', align: 'center', children: [text('A card'), text('Its second line')] },
  { type: 'box', variant: 'inset', align: 'start', children: [text('Inset')] },
  { type: 'section', title: 'A section', footer: 'What it is for.', children: [text('Inside the section')] },
  { type: 'spacer', size: 'large', grow: true },
  { type: 'divider', key: 'rule' },
  { type: 'collapsible', title: 'More', open: true, onChange: invoke('fold', { id: 'more' }), children: [text('Shown open')] },
  {
    type: 'tabs',
    value: 'week',
    onSelect: invoke('tab'),
    tabs: [
      { id: 'day', title: 'Today', icon: 'calendar', children: [text('Twelve plays')] },
      { id: 'week', title: 'This week', children: [text('Ninety plays')] },
    ],
  },
  { type: 'text', text: 'Across its parent', width: 'fill', key: 'wide' },
])

// ── content.json ─────────────────────────────────────────────────────────────

const PET: AssetSize = { path: 'assets/pet.webp', width: 1536, height: 1872 }
const MARK: AssetSize = { path: 'assets/mark.png', width: 256, height: 256 }

const content = detail([
  { type: 'text', text: 'A title', style: 'title' },
  { type: 'text', text: 'A heading', style: 'heading', tone: 'accent' },
  { type: 'text', text: 'Body words that run on for a while', style: 'body', lines: 2 },
  { type: 'text', text: 'A caption', style: 'caption', tone: 'muted' },
  { type: 'text', text: 'A label', style: 'label' },
  { type: 'text', text: 'songstress dev --server http://nas.local', style: 'code', lines: 1 },
  { type: 'prose', blocks: ['A paragraph with *emphasis*.', '- one', '- two', 'Read [the docs](https://songstress.app/docs).'] },
  { type: 'icon', name: 'music', size: 'small' },
  { type: 'icon', name: 'heart', size: 'medium', tone: 'danger' },
  { type: 'icon', name: 'star', size: 'large' },
  { type: 'image', source: { cover: 'album', id: 'al-1' }, description: 'The album', shape: 'square' },
  { type: 'image', source: { url: 'https://img.example/wide.png' }, description: 'A wide picture', shape: 'wide' },
  { type: 'image', source: { asset: MARK.path }, description: 'The mark', shape: 'circle' },
  { type: 'image', source: { asset: PET.path }, description: 'The pet' },
  {
    type: 'sprite',
    source: { asset: PET.path },
    frameWidth: 192,
    frameHeight: 208,
    frames: 6,
    row: 1,
    rate: 10,
    loop: false,
    then: { row: 0, frames: 6, rate: 8, loop: true },
    playing: true,
    size: 'large',
    description: 'The pet waves, then sits',
  },
  { type: 'sprite', source: { asset: PET.path }, frameWidth: 192, frameHeight: 208, frames: 8, playing: false },
  {
    type: 'sprite',
    source: { asset: PET.path },
    frameWidth: 192,
    frameHeight: 208,
    frames: 6,
    durations: [280, 110, 110, 140, 140, 320],
    loop: false,
    then: { row: 1, frames: 4, durations: [140, 140, 140, 280] },
    description: 'The pet idles, each frame as long as its own, then waves',
  },
  { type: 'cover', of: 'song', id: 'so-1', size: 'small' },
  { type: 'cover', of: 'album', id: 'al-1', size: 'medium', description: 'Kind of Blue' },
  { type: 'cover', of: 'artist', id: 'ar-1', size: 'large' },
  { type: 'cover', of: 'playlist', id: 'pl-1' },
  { type: 'badge', text: 'Beta', tone: 'warning' },
  { type: 'progress', value: 0.4, label: 'Synced' },
  { type: 'progress', value: 1, variant: 'ring' },
  { type: 'progress', label: 'Working' },
  { type: 'banner', tone: 'success', title: 'All synced', text: 'Nothing left to send.', button: { title: 'Open', action: { type: 'navigate', to: { page: 'recent' } } } },
  { type: 'empty', title: 'Nothing played yet', text: 'Play a song to see it here.', icon: 'music', button: { title: 'Refresh', action: { type: 'refresh' } } },
  { type: 'empty', title: 'No results' },
  { type: 'skeleton' },
  { type: 'skeleton', shape: 'row', count: 4 },
  { type: 'skeleton', shape: 'card', count: 2 },
  { type: 'skeleton', shape: 'image', count: 1 },
])

// ── controls.json ────────────────────────────────────────────────────────────

const buttons = EMPHASES.map((emphasis): ButtonBlock => ({ type: 'button', title: `A ${emphasis} button`, emphasis, action: invoke('press', { emphasis }) }))

const controls = detail([
  ...buttons,
  { type: 'button', title: 'Saving', icon: 'sync', busy: true, action: invoke('save') },
  { type: 'button', title: 'Not now', disabled: true, action: invoke('later') },
  { type: 'button', title: 'Old style', style: 'destructive', action: { type: 'confirm', title: 'Forget it?', destructive: true, action: invoke('forget') } },
  { type: 'icon-button', icon: 'heart', label: 'Like', emphasis: 'primary', action: invoke('like') },
  { type: 'icon-button', icon: 'trash', label: 'Delete', disabled: true, busy: false, action: invoke('delete') },
  { type: 'menu', title: 'More', icon: 'more', items: [{ title: 'Share', icon: 'share', action: { type: 'share', text: 'A song' } }, { title: 'Remove', destructive: true, action: invoke('remove') }] },
  { type: 'switch', label: 'Scrobble', help: 'Send what you play.', value: true, onChange: invoke('set', { key: 'scrobble' }) },
  { type: 'checkbox', label: 'Only loved songs', value: false, disabled: true, onChange: invoke('set', { key: 'loved' }) },
  { type: 'slider', label: 'Volume', value: 40, minimum: 0, maximum: 100, step: 5, onChange: invoke('set', { key: 'volume' }) },
  {
    type: 'select',
    label: 'Service',
    placeholder: 'Pick a service',
    value: 'b',
    options: [
      { value: 'a', title: 'Last.fm' },
      { value: 'b', title: 'ListenBrainz' },
    ],
    onChange: invoke('set', { key: 'service' }),
  },
  {
    type: 'segmented',
    label: 'Range',
    value: 'week',
    options: [
      { value: 'day', title: 'Day' },
      { value: 'week', title: 'Week' },
      { value: 'year', title: 'Year' },
    ],
    onChange: invoke('range'),
  },
  { type: 'text-field', label: 'Name', value: 'Reyna', placeholder: 'Your name', maxLength: 40, onChange: invoke('name'), onSubmit: invoke('save-name') },
  { type: 'text-field', label: 'Notes', help: 'A few lines.', value: '', multiline: true, onSubmit: invoke('save-notes', 'notes') },
  { type: 'search-field', value: 'blue', label: 'Search plays', placeholder: 'Search', onChange: invoke('search'), onSubmit: invoke('search', { now: true }) },
  { type: 'date-picker', label: 'Since', value: '2026-11-01', minimum: '2026-01-01', maximum: '2026-12-31', onChange: invoke('since') },
])

// ── collections.json ─────────────────────────────────────────────────────────

const loved: Row = {
  type: 'row',
  id: 'r1',
  key: 'row-r1',
  title: 'Blue in Green',
  subtitle: 'Miles Davis',
  leading: { type: 'cover', of: 'album', id: 'al-1', size: 'small' },
  trailing: { type: 'switch', label: 'Loved', value: true, onChange: invoke('love', { id: 'r1' }) },
  badge: { type: 'badge', text: 'Top', tone: 'accent' },
  action: { type: 'navigate', to: { page: 'song', params: { id: 'r1' } } },
  menu: [{ title: 'Queue', action: { type: 'queue', what: { songIds: ['so-1'] }, next: true } }],
}

const collections = detail([
  {
    type: 'list',
    title: 'Loved lately',
    empty: { title: 'Nothing loved yet', icon: 'heart' },
    items: [
      loved,
      { type: 'row', id: 'r2', title: 'So What', leading: { type: 'icon', name: 'music' }, trailing: { type: 'text', text: '9:22', tone: 'muted' } },
      { type: 'row', id: 'r3', title: 'Waiting', disabled: true, leading: { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 4 }, trailing: { type: 'progress', value: 0.5 } },
      { type: 'row', id: 'r4', title: 'Freddie Freeloader', leading: { type: 'image', source: { cover: 'song', id: 'so-2' }, description: '' }, trailing: { type: 'icon-button', icon: 'play', label: 'Play', action: { type: 'play', what: { songIds: ['so-2'] } } } },
      { type: 'row', id: 'r5', title: 'Flamenco Sketches', trailing: { type: 'button', title: 'Send', action: invoke('send', { id: 'r5' }) } },
      { type: 'row', id: 'r6', title: 'All Blues', trailing: { type: 'badge', text: 'New' }, leading: { type: 'icon', name: 'star', tone: 'warning' } },
      { type: 'song', songId: 'so-3', key: 'song-3' },
    ],
  },
  {
    type: 'table',
    columns: [
      { id: 'song', title: 'Song' },
      { id: 'state', title: 'State' },
      { id: 'done', title: 'Done', align: 'end' },
      { id: 'at', title: 'When', align: 'end' },
    ],
    rows: [
      {
        id: 't1',
        cells: [
          { type: 'text', text: 'Blue in Green' },
          { type: 'badge', text: 'Sent', tone: 'success' },
          { type: 'progress', value: 1 },
          { type: 'time', at: '2026-11-27T08:30:00Z' },
        ],
        action: invoke('open', { id: 't1' }),
      },
      {
        id: 't2',
        cells: [
          { type: 'text', text: 'So What', tone: 'muted' },
          { type: 'badge', text: 'Waiting' },
          { type: 'progress', value: 0.25 },
          { type: 'time', at: '2026-11-26T22:05:30+08:00' },
        ],
      },
    ],
    empty: { title: 'Nothing sent yet' },
  },
  {
    type: 'tree',
    onExpand: invoke('expand'),
    nodes: [
      {
        type: 'node',
        id: 'n1',
        key: 'year-2026',
        title: '2026',
        open: true,
        children: [{ type: 'node', id: 'n1-1', title: 'November', expandable: true }, { type: 'song', songId: 'so-1' }],
      },
      { type: 'node', id: 'n2', title: '2025', expandable: true, trailing: { type: 'badge', text: '312' } },
    ],
  },
  { type: 'shelf', title: 'For you', items: [{ type: 'card', id: 'c1', key: 'card-c1', title: 'This week', subtitle: '42 plays' }, { type: 'album', albumId: 'al-1' }] },
  {
    type: 'grid',
    columns: 2,
    children: [
      { type: 'card', id: 'c2', title: 'Charts', image: { cover: 'playlist', id: 'pl-1' }, action: invoke('charts'), menu: [{ title: 'Hide', action: invoke('hide', { id: 'c2' }) }], grow: true },
      { type: 'card', id: 'c3', title: 'Mixes', width: 'fill' },
    ],
  },
  { type: 'play-button', what: { albumId: 'al-1' } },
  { type: 'play-button', what: { songIds: ['so-1', 'so-2'] }, title: 'Play both' },
  { type: 'song', songId: 'so-1' },
  { type: 'album', albumId: 'al-1' },
  { type: 'artist', artistId: 'ar-1', key: 'artist' },
  { type: 'playlist', playlistId: 'pl-1' },
])

// ── panel.json ───────────────────────────────────────────────────────────────

const panel: PanelContent = {
  children: [
    { type: 'box', variant: 'card', gap: 'small', children: [text('Played 12 times this week'), { type: 'progress', value: 0.6, variant: 'ring' }] },
    { type: 'list', items: [{ type: 'row', id: 'p1', title: 'Similar: So What', leading: { type: 'cover', of: 'song', id: 'so-2', size: 'small' } }] },
    { type: 'segmented', label: 'Show', value: 'plays', options: [{ value: 'plays', title: 'Plays' }, { value: 'loves', title: 'Loves' }], onChange: invoke('show') },
  ],
}

// ── screens.json ─────────────────────────────────────────────────────────────

const listScreen: ListScreen = {
  type: 'list',
  sections: [
    {
      title: 'Today',
      items: [
        { type: 'row', id: 's1', key: 'play-s1', title: 'Blue Monday', leading: { type: 'cover', of: 'album', id: 'al-1', size: 'small' }, trailing: { type: 'text', text: '3:52' } },
        { type: 'row', id: 's2', key: 'play-s2', title: 'Elsewhere', leading: { type: 'icon', name: 'music' }, trailing: { type: 'icon-button', icon: 'heart', label: 'Love', action: invoke('love', { id: 's2' }) }, disabled: true },
        { type: 'song', songId: 'so-1', key: 'song-so-1' },
      ],
    },
  ],
}

const yearNode: TreeNode = {
  type: 'node',
  id: 'y1',
  key: 'y-2026',
  title: '2026',
  leading: { type: 'icon', name: 'folder' },
  trailing: { type: 'badge', text: '12' },
  children: [{ type: 'node', id: 'y1-1', key: 'y-2026-11', title: 'November', trailing: { type: 'progress', value: 0.3 }, expandable: true }],
}

const treeScreen: TreeScreen = { type: 'tree', nodes: [yearNode, { type: 'song', songId: 'so-2', key: 'song-so-2' }] }

// ── handlers.json and canvas.json: as a mounted client page posts them ───────

/** Where a node's interface holds an action a function may stand in. */
const HANDLER_PLACES = new Set(['action', 'onChange', 'onSubmit', 'onSelect', 'onExpand'])

/** A tree as a client mount posts it: every action in a handler place is a
 * function there, `{ "$handler": n }`, numbered in the order met, and the
 * first `confirm` keeps its question with a function inside. */
function asMounted(tree: unknown): unknown {
  let next = 0
  let confirmed = false
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk)
    if (value === null || typeof value !== 'object') return value
    return Object.fromEntries(
      Object.entries(value).map(([key, part]) => {
        if (!HANDLER_PLACES.has(key) || part === null || typeof part !== 'object' || !('type' in part)) return [key, walk(part)]
        next += 1
        if (part.type === 'confirm' && !confirmed) {
          confirmed = true
          return [key, { ...part, action: { $handler: next } }]
        }
        return [key, { $handler: next }]
      }),
    )
  }
  return walk(tree)
}

const handlers = [asMounted(controls), asMounted(collections), asMounted(detail([layout.children.at(-3) as Block, layout.children.at(-2) as Block]))] as DrawnDetail[]

const canvas: DrawnPanel = {
  children: [
    { type: 'canvas', height: 160, description: 'The pet, running while a song plays', draw: { $handler: 1 }, onPointer: { $handler: 2 }, key: 'pet' },
    { type: 'canvas', height: 240, width: 320, context: 'webgl2', motion: 'essential', description: 'A visualiser of the song playing', draw: { $handler: 3 } },
  ],
}

// ── refused.json ─────────────────────────────────────────────────────────────

/** Blocks nested `levels` deep. */
const nested = (levels: number): Block => (levels === 0 ? text('Deep') : { type: 'stack', children: [nested(levels - 1)] })

const repeat = <Item>(count: number, make: (at: number) => Item): Item[] => Array.from({ length: count }, (_, at) => make(at))

const handledButtons = (from: number) => repeat(101, (at) => ({ type: 'button', title: 'Go', action: { $handler: from + at } }))

const tabsOf = (count: number) => repeat(count, (at) => ({ id: `t${at}`, title: `Tab ${at}`, children: [text('A tab')] }))

const canvasNode = (height: number) => ({ type: 'canvas', height, description: 'Pixels', draw: { $handler: height } })

const empty: DrawnDetail = { type: 'detail', children: [] }

// A slider's numbers are held to what a 32-bit float carries (both phones
// hand them to the system as one); any count of steps is kept: a seek over a
// song's milliseconds, or a billion steps.
const PAST_A_FLOAT = { type: 'slider', label: 'Past a float', value: 0, minimum: 0, maximum: 1e39 }
const ONE_BOUND = { type: 'slider', label: 'Bounds a float makes one', value: 1, minimum: 1, maximum: 1.00000001 }
const TINY_STEP = { type: 'slider', label: 'A step a float makes nothing', value: 0.5, minimum: 0, maximum: 1 }
const SEEK = { type: 'slider', label: 'Seek', value: 61000, minimum: 0, maximum: 300000, step: 1 }
const BILLION = { type: 'slider', label: 'A billion steps', value: 0, minimum: 0, maximum: 1000000000, step: 1 }
const FLOAT_VALUE = { type: 'slider', label: 'A value past a float', minimum: 0, maximum: 1 }
const floatForm = (fields: Record<string, unknown>[]) => ({ type: 'form', sections: [{ fields }], submit: { title: 'Save', command: 'save' } }) as unknown as DrawnDetail
const named = (name: string, field: Record<string, unknown>) => ({ ...field, name })
// The largest float is kept; a number just past it is none in both readers.
const LARGEST = { type: 'slider', label: 'The largest', value: 0, minimum: 0, maximum: 3.4028234663852886e38 }
const LOWEST = { type: 'slider', label: 'The lowest', value: 0, minimum: -3.4028234663852886e38, maximum: 0 }

// A day is a real one: 29 February in a leap year only (2028 and 2000, never
// 1900 or 2026); the year 1 is a year.
const LATE_DAYS = { type: 'date-picker', label: 'Late', maximum: '2028-02-29', onChange: invoke('set') }
const EARLY_DAYS = { type: 'date-picker', label: 'Early', value: '0001-01-01', maximum: '2000-02-29', onChange: invoke('set') }

// A date's bounds the wrong way round are kept by no reader (a native picker
// traps on such a range: F2 of the final review), a value outside the bounds
// kept is held between them (no control moves it and reports a change no
// finger made), and a slider's step longer than its range is left out.
const REVERSED = { type: 'date-picker', label: 'From', value: '2026-06-01', minimum: '2026-12-31', maximum: '2026-01-01' }
const BEFORE = { type: 'date-picker', label: 'Before', value: '2020-01-01', minimum: '2026-01-01', maximum: '2026-12-31' }
const AFTER = { type: 'date-picker', label: 'After', value: '2027-03-01', maximum: '2026-12-31' }
const WIDE_STEP = { type: 'slider', label: 'A step past its range', value: 0.5, minimum: 0, maximum: 1, step: 5 }
/** What every reader keeps of REVERSED, BEFORE, AFTER and WIDE_STEP. */
const KEPT_DAYS = [
  { type: 'date-picker', label: 'From', value: '2026-06-01' },
  { ...BEFORE, value: '2026-01-01' },
  { ...AFTER, value: '2026-12-31' },
  { type: 'slider', label: 'A step past its range', value: 0.5, minimum: 0, maximum: 1 },
]
const ASKED_DAYS = [REVERSED, BEFORE, AFTER, WIDE_STEP]
const setting = (block: Record<string, unknown>) => ({ ...block, onChange: invoke('set') })
const daysPage = (blocks: Record<string, unknown>[]) => ({ type: 'detail', children: blocks.map(setting) }) as unknown as DrawnDetail
const daysForm = (fields: Record<string, unknown>[]) => floatForm(fields.map((field, at) => named(`d${at}`, field)))
/** The edges every reader keeps whole: one day to choose from, and a step as long as its slider. */
const EDGES = [
  { type: 'date-picker', label: 'On', value: '2026-05-01', minimum: '2026-05-01', maximum: '2026-05-01' },
  { type: 'slider', label: 'Off or on', value: 0, minimum: 0, maximum: 1, step: 1 },
]
const dayCases: RefusedCase[] = [
  { name: 'a date of one day to choose from, and a step as long as its slider, kept whole', kind: 'page', tree: daysPage(EDGES), apps: daysPage(EDGES), server: daysPage(EDGES) },
  {
    name: 'dates whose bounds are the wrong way round or whose value is outside them, and a step past its slider',
    kind: 'page',
    tree: daysPage(ASKED_DAYS),
    apps: daysPage(KEPT_DAYS),
    server: daysPage(KEPT_DAYS),
  },
  {
    name: 'a form’s dates whose bounds are the wrong way round or whose value is outside them, and a step past its slider',
    kind: 'page',
    tree: daysForm(ASKED_DAYS),
    apps: daysForm(KEPT_DAYS),
    server: daysForm(KEPT_DAYS),
  },
]

// A table's instants, each with whether every reader keeps it: one rule by
// arithmetic, so a day V8 moves on (30 February) or an hour it takes (24:00)
// is kept nowhere.
const INSTANTS: [string, boolean][] = [
  ['2026-11-26T22:05:30.123+08:00', true],
  ['2028-02-29T00:00Z', true],
  ['2026-02-30T10:00Z', false],
  ['2026-11-26T24:00Z', false],
  ['2026-11-26T22:05:60Z', false],
  ['2026-11-26T22:05:30.5+08:00', false],
  ['2026-11-26T22:05+24:00', false],
]
const instants = (cells: unknown[]) => ({
  type: 'table',
  columns: [{ id: 'at', title: 'When' }],
  rows: cells.map((cell, at) => ({ id: `i${at}`, cells: [cell] })),
})

// A node drawn with `children: []` holds none given: an expandable one (its
// nodes not loaded yet) still opens, and one that is not is a leaf.
const LAZY_NODES = (children?: []) => ({
  type: 'tree',
  nodes: [
    { type: 'node', id: 'jazz', title: 'Jazz', expandable: true, ...(children && { children }) },
    { type: 'node', id: 'pop', title: 'Pop', ...(children && { children }) },
  ],
})
const lazyNodes: RefusedCase = {
  name: 'tree nodes whose children are an empty list: an expandable one still opens',
  kind: 'page',
  tree: detail([LAZY_NODES([]) as unknown as Block]),
  apps: detail([LAZY_NODES() as unknown as Block]) as DrawnDetail,
  server: detail([LAZY_NODES() as unknown as Block]) as DrawnDetail,
}

// A row, a card, a tree's node and a table's row with no id (none, an empty
// one, a number) are drawn by no app: every reader leaves each out, and keeps
// the rows around it (the SDK's log says which, src/ui/runtime/unnamed.ts).
type Item = { id?: unknown } & Record<string, unknown>
const withIds = (items: Item[]) => items.filter((item) => typeof item.id === 'string' && item.id !== '')
const UNNAMED_BLOCKS = (keep: (items: Item[]) => Item[]) => [
  { type: 'list', title: 'Rows', items: keep([{ type: 'row', title: 'No id' }, { type: 'row', id: 'kept', title: 'Kept' }, { type: 'row', id: '', title: 'An empty id' }, { type: 'row', id: 7, title: 'A number' }]) },
  { type: 'shelf', title: 'Cards', items: keep([{ type: 'card', title: 'No id' }, { type: 'card', id: 'kept', title: 'Kept' }]) },
  { type: 'tree', nodes: keep([{ type: 'node', id: 'kept', title: 'Kept', children: [{ type: 'node', title: 'No id' }, { type: 'node', id: 'under', title: 'Under' }] }]) },
  { type: 'table', columns: [{ id: 'name', title: 'Name' }], rows: keep([{ cells: [{ type: 'text', text: 'No id' }] }, { id: 'kept', cells: [{ type: 'text', text: 'Kept' }] }]) },
]
const keptOf = (items: Item[]) =>
  withIds(items).map((item) => {
    const children = (item as { children?: Item[] }).children
    return children ? { ...item, children: withIds(children) } : item
  })
const unnamedRows: RefusedCase = {
  name: 'a row, a card, a tree’s node and a table’s row with no id, an empty one or a number: none is drawn, the rest are',
  kind: 'page',
  tree: detail(UNNAMED_BLOCKS((items) => items) as unknown as Block[]),
  apps: detail(UNNAMED_BLOCKS(keptOf) as unknown as Block[]) as DrawnDetail,
  server: detail(UNNAMED_BLOCKS(keptOf) as unknown as Block[]) as DrawnDetail,
}

const refused: RefusedCase[] = [
  { name: 'a tree 17 deep', kind: 'page', tree: detail([nested(16)]), apps: 'too-large', server: 'too-large' },
  {
    name: '301 handlers',
    kind: 'page',
    tree: detail(repeat(3, (at) => ({ type: 'section', children: handledButtons(at * 101 + 1) }) as unknown as Block)),
    apps: 'too-large',
    server: { type: 'detail', children: repeat(3, () => ({ type: 'section', children: [] })) },
  },
  { name: '7 tabs', kind: 'page', tree: detail([{ type: 'tabs', tabs: tabsOf(7) }]), apps: 'too-large', server: 'too-large' },
  {
    name: '9 columns',
    kind: 'page',
    tree: detail([{ type: 'table', columns: repeat(9, (at) => ({ id: `c${at}`, title: `Column ${at}` })), rows: [] }]),
    apps: 'too-large',
    server: 'too-large',
  },
  { name: '3 canvases', kind: 'page', tree: { type: 'detail', children: [canvasNode(40), canvasNode(41), canvasNode(42)] }, apps: 'too-large', server: empty },
  {
    name: 'a text with a colour, a size and a style of its own',
    kind: 'page',
    tree: { type: 'detail', children: [{ type: 'text', text: 'Plain', color: '#ff00ff', fontSize: 40, style: 'giant' }] },
    apps: detail([text('Plain')]) as DrawnDetail,
    server: detail([text('Plain')]) as DrawnDetail,
  },
  {
    name: 'a gap in pixels',
    kind: 'page',
    tree: { type: 'detail', children: [{ type: 'stack', gap: '12px', children: [text('Close')] }] },
    apps: detail([{ type: 'stack', children: [text('Close')] }]) as DrawnDetail,
    server: detail([{ type: 'stack', children: [text('Close')] }]) as DrawnDetail,
  },
  {
    name: 'a sprite of 65 frames and one with a frame 300 wide',
    kind: 'page',
    tree: {
      type: 'detail',
      children: [
        { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 20, frameHeight: 20, frames: 65 },
        { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 300, frameHeight: 20, frames: 2 },
        text('After them'),
      ],
    },
    apps: detail([text('After them')]) as DrawnDetail,
    server: detail([text('After them')]) as DrawnDetail,
  },
  { name: 'a canvas 2,000 high', kind: 'page', tree: { type: 'detail', children: [canvasNode(2000)] }, apps: empty, server: empty },
  {
    name: 'an asset path that climbs out, and an address that runs code',
    kind: 'page',
    tree: {
      type: 'detail',
      children: [
        { type: 'image', source: { asset: '../secrets.png' }, description: 'x' },
        { type: 'image', source: { asset: '/etc/mark.png' }, description: 'x' },
        { type: 'image', source: { url: 'javascript:alert(1)' }, description: 'x' },
        text('Still here'),
      ],
    },
    apps: detail([text('Still here')]) as DrawnDetail,
    server: detail([text('Still here')]) as DrawnDetail,
  },
  {
    name: 'a switch with no label',
    kind: 'page',
    tree: { type: 'detail', children: [{ type: 'switch', value: true, onChange: invoke('set') }, text('Beside it')] },
    apps: detail([text('Beside it')]) as DrawnDetail,
    server: detail([text('Beside it')]) as DrawnDetail,
  },
  {
    name: 'a segmented control and tabs that repeat themselves',
    kind: 'page',
    tree: {
      type: 'detail',
      children: [
        { type: 'segmented', label: 'Range', value: 'a', options: [{ value: 'a', title: 'Day' }, { value: 'b', title: 'Day' }, { value: 'c', title: 'Week' }] },
        { type: 'tabs', tabs: [{ id: 'x', title: 'One', children: [text('1')] }, { id: 'x', title: 'Two', children: [text('2')] }, { id: 'y', title: 'Three', children: [text('3')] }] },
      ],
    },
    apps: detail([
      { type: 'segmented', label: 'Range', value: 'a', options: [{ value: 'a', title: 'Day' }, { value: 'c', title: 'Week' }] },
      { type: 'tabs', tabs: [{ id: 'x', title: 'One', children: [text('1')] }, { id: 'y', title: 'Three', children: [text('3')] }] },
    ]) as DrawnDetail,
    server: detail([
      { type: 'segmented', label: 'Range', value: 'a', options: [{ value: 'a', title: 'Day' }, { value: 'c', title: 'Week' }] },
      { type: 'tabs', tabs: [{ id: 'x', title: 'One', children: [text('1')] }, { id: 'y', title: 'Three', children: [text('3')] }] },
    ]) as DrawnDetail,
  },
  {
    name: 'handler ids that are no whole number from 1',
    kind: 'page',
    tree: {
      type: 'detail',
      children: [{ type: 'list', items: [{ type: 'row', id: 'a', title: 'Minus one', action: { $handler: -1 } }, { type: 'row', id: 'b', title: 'A half', action: { $handler: 1.5 } }] }],
    },
    apps: detail([{ type: 'list', items: [{ type: 'row', id: 'a', title: 'Minus one' }, { type: 'row', id: 'b', title: 'A half' }] }]) as DrawnDetail,
    server: detail([{ type: 'list', items: [{ type: 'row', id: 'a', title: 'Minus one' }, { type: 'row', id: 'b', title: 'A half' }] }]) as DrawnDetail,
  },
  {
    name: 'a node of a type nobody knows',
    kind: 'page',
    tree: { type: 'detail', children: [{ type: 'hologram', depth: 3 }, text('Still here')] },
    apps: { type: 'detail', children: [{ type: 'unknown', name: 'hologram' }, text('Still here')] },
    server: detail([text('Still here')]) as DrawnDetail,
  },
  {
    name: 'sliders whose numbers a 32-bit float cannot carry, beside ones of many steps',
    kind: 'page',
    tree: { type: 'detail', children: [PAST_A_FLOAT, ONE_BOUND, { ...FLOAT_VALUE, value: -1e39 }, { ...TINY_STEP, step: 1e-46 }, SEEK, BILLION] },
    apps: { type: 'detail', children: [TINY_STEP, SEEK, BILLION] } as unknown as DrawnDetail,
    server: { type: 'detail', children: [TINY_STEP, SEEK, BILLION] } as unknown as DrawnDetail,
  },
  {
    name: 'a form’s sliders whose numbers a 32-bit float cannot carry, beside ones of many steps',
    kind: 'page',
    tree: floatForm([
      named('a', PAST_A_FLOAT),
      named('b', ONE_BOUND),
      named('c', { ...FLOAT_VALUE, value: -1e39 }),
      named('d', { ...TINY_STEP, step: 1e-46 }),
      named('e', SEEK),
      named('f', BILLION),
    ]),
    apps: floatForm([named('c', FLOAT_VALUE), named('d', TINY_STEP), named('e', SEEK), named('f', BILLION)]),
    server: floatForm([named('c', FLOAT_VALUE), named('d', TINY_STEP), named('e', SEEK), named('f', BILLION)]),
  },
  {
    name: 'a slider bound just past the largest float, beside the largest itself',
    kind: 'page',
    tree: { type: 'detail', children: [{ ...PAST_A_FLOAT, label: 'Just past', maximum: 3.4028235e38 }, LARGEST, LOWEST] },
    apps: { type: 'detail', children: [LARGEST, LOWEST] } as unknown as DrawnDetail,
    server: { type: 'detail', children: [LARGEST, LOWEST] } as unknown as DrawnDetail,
  },
  {
    name: 'a collapsible with no title and 201 children, and a menu with no title and 11 entries',
    kind: 'page',
    tree: {
      type: 'detail',
      children: [
        { type: 'collapsible', children: repeat(201, () => text('Inside')) },
        { type: 'menu', items: repeat(11, (at) => ({ title: `Entry ${at}`, action: invoke('pick') })) },
        text('Beside them'),
      ],
    },
    apps: detail([text('Beside them')]) as DrawnDetail,
    server: detail([text('Beside them')]) as DrawnDetail,
  },
  {
    name: 'days that are no real day',
    kind: 'page',
    tree: { type: 'detail', children: [{ ...LATE_DAYS, value: '9999-99-99', minimum: '2026-02-29' }, { ...EARLY_DAYS, minimum: '1900-02-29' }] },
    apps: { type: 'detail', children: [LATE_DAYS, EARLY_DAYS] } as unknown as DrawnDetail,
    server: { type: 'detail', children: [LATE_DAYS, EARLY_DAYS] } as unknown as DrawnDetail,
  },
  {
    name: 'instants that are no real instant, or that engines read apart',
    kind: 'page',
    tree: { type: 'detail', children: [instants(INSTANTS.map(([at]) => ({ type: 'time', at })))] },
    apps: { type: 'detail', children: [instants(INSTANTS.map(([at, kept]) => (kept ? { type: 'time', at } : { type: 'text', text: '' })))] } as unknown as DrawnDetail,
    server: { type: 'detail', children: [instants(INSTANTS.map(([at, kept]) => (kept ? { type: 'time', at } : { type: 'text', text: '' })))] } as unknown as DrawnDetail,
  },
  {
    name: 'an overlay of 201 nodes',
    kind: 'overlay',
    tree: { children: repeat(201, (at) => text(`Line ${at}`)) },
    apps: 'too-large',
    server: 'too-large',
  },
  {
    name: 'durations of the wrong length, and one too short',
    kind: 'page',
    assets: [PET],
    tree: detail([
      { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 3, durations: [100, 100] },
      { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 2, durations: [100, 15], then: { row: 1, frames: 2, durations: [100, 100.5] } },
    ] as Block[]),
    apps: detail([
      { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 3 },
      { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 2, then: { row: 1, frames: 2 } },
    ]) as DrawnDetail,
    server: detail([
      { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 3 },
      { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 2, then: { row: 1, frames: 2 } },
    ]) as DrawnDetail,
  },
]

// ── overlay.json and status.json (API 0.1.13) ────────────────────────────────

/** An overlay's tree: a panel's, held to 60 nodes. */
const overlay: DrawnPanel = {
  children: [
    { type: 'sprite', source: { asset: PET.path }, frameWidth: 192, frameHeight: 208, frames: 6, durations: [280, 110, 110, 140, 140, 320], size: 'small', description: 'Prince, resting' },
    { type: 'text', text: 'Asleep for 12 more minutes', style: 'caption' },
  ],
}

/** An overlay at its 60 nodes, a list and its 59 rows: each row's badge is part of its row, never a node of its
 * own, in every reader (the runtime's too). */
const badgedRows: DrawnPanel = {
  children: [{ type: 'list', items: repeat(59, (at) => ({ type: 'row', id: `r${at}`, title: `Row ${at}`, badge: { type: 'badge', text: 'New' } })) }],
}

/** What a status item shows set from code: a sprite in the icon's place, the icon an older app draws. */
const statuses: DrawnStatus[] = [
  { text: 'Asleep', icon: 'moon', sprite: { type: 'sprite', source: { asset: PET.path }, frameWidth: 192, frameHeight: 208, frames: 6, durations: [280, 110, 110, 140, 140, 320] } },
  { sprite: { type: 'sprite', source: { asset: PET.path }, frameWidth: 192, frameHeight: 208, frames: 8, row: 2, rate: 12 }, tooltip: 'Prince runs while a song plays' },
  { text: '12 min left', icon: 'clock', tone: 'info', progress: 0.4 },
]

// ── files.json (API 0.1.14) ──────────────────────────────────────────────────

/** A page of a member's own files: an image and a sprite by name, and the
 * actions that ask for files. */
const memberFiles: DetailScreen = detail([
  { type: 'image', source: { file: 'pets/prince.webp' }, description: 'Prince, as you added him', shape: 'square' },
  { type: 'sprite', source: { file: 'pets/prince-atlas.png' }, frameWidth: 192, frameHeight: 208, frames: 8, row: 1, rate: 10, loop: true, description: 'Prince runs' },
  {
    type: 'button',
    title: 'Add a pet',
    action: { type: 'upload', title: 'Add a Codex pet', accept: ['image', 'json'], folder: 'pets', many: true, command: 'add-pet', input: { from: 'page' } },
  },
  { type: 'button', title: 'Restore a backup', action: { type: 'upload', accept: ['json', 'text'], command: 'restore' } },
  { type: 'button', title: 'Then pick', action: { type: 'confirm', title: 'Add one?', action: { type: 'upload', accept: ['image'], command: 'add' } } },
])

/** What no reader keeps of a file: a name the store refuses, a file that is
 * no image as a picture, and uploads that take nothing, name a folder the
 * store refuses, or come a question too deep. */
const refusedFiles: RefusedCase = {
  name: 'files the store would refuse, and uploads no app can carry out',
  kind: 'page',
  tree: detail([
    { type: 'image', source: { file: '../prince.webp' }, description: 'Out of the store' },
    { type: 'image', source: { file: 'Pets/Prince.webp' }, description: 'Capitals' },
    { type: 'image', source: { file: 'pets/pet.json' }, description: 'No image' },
    { type: 'image', source: { file: 'pets/logo.svg' }, description: 'SVG' },
    { type: 'image', source: { file: 'a/b/c/d/deep.png' }, description: 'Four folders' },
    { type: 'image', source: { file: 'pets/prince.constructor' }, description: 'An ending that is no type' },
    { type: 'image', source: { file: 'prince.__proto__' }, description: 'Another' },
    { type: 'sprite', source: { file: 'pets/atlas.gif' }, frameWidth: 192, frameHeight: 208, frames: 8 },
    { type: 'sprite', source: { file: 'pets/atlas.constructor' }, frameWidth: 192, frameHeight: 208, frames: 8 },
    { type: 'button', title: 'Nothing taken', action: { type: 'upload', accept: ['video'], command: 'add' } },
    { type: 'button', title: 'Up and out', action: { type: 'upload', accept: ['image'], folder: '../pets', command: 'add' } },
    { type: 'button', title: 'No command', action: { type: 'upload', accept: ['image'] } },
    {
      type: 'button',
      title: 'Too deep',
      action: { type: 'confirm', title: 'Sure?', action: { type: 'confirm', title: 'Very sure?', action: { type: 'upload', accept: ['image'], command: 'add' } } },
    },
    text('Kept'),
  ] as Block[]),
  apps: detail([text('Kept')]) as DrawnDetail,
  server: detail([text('Kept')]) as DrawnDetail,
}

// ── the files ────────────────────────────────────────────────────────────────

const BOTH: Reader[] = ['apps', 'server']

const FILES: Record<string, TreesFile> = {
  'layout.json': { kind: 'page', readers: BOTH, trees: [layout] },
  'content.json': { kind: 'page', readers: BOTH, assets: [PET, MARK], trees: [content] },
  'controls.json': { kind: 'page', readers: BOTH, trees: [controls] },
  'collections.json': { kind: 'page', readers: BOTH, assets: [PET], trees: [collections] },
  'panel.json': { kind: 'panel', readers: BOTH, trees: [panel] },
  'screens.json': { kind: 'page', readers: BOTH, trees: [listScreen, treeScreen] },
  'handlers.json': { kind: 'page', readers: ['apps'], trees: handlers },
  'canvas.json': { kind: 'panel', readers: ['apps'], trees: [canvas] },
  'overlay.json': { kind: 'overlay', readers: BOTH, assets: [PET], trees: [overlay, badgedRows] },
  'status.json': { kind: 'status', readers: BOTH, assets: [PET], trees: statuses },
  'files.json': { kind: 'page', readers: BOTH, trees: [memberFiles] },
}

const NOTE = 'Written by "pnpm --dir packages/extensions ui-trees:record" from src/test/uiTreesV3.ts. Never edit it by hand.'

/** Each file of testdata/ui-v3/ by name, as the folder keeps it. */
export function uiTreesV3Fixtures(): Record<string, string> {
  const files = Object.entries(FILES).map(([name, file]) => [name, `${JSON.stringify({ note: NOTE, ...file }, null, 2)}\n`])
  const cases = `${JSON.stringify({ note: NOTE, readers: BOTH, cases: [...refused, refusedFiles, ...dayCases, lazyNodes, unnamedRows] }, null, 2)}\n`
  return Object.fromEntries([...files, ['refused.json', cases]])
}
