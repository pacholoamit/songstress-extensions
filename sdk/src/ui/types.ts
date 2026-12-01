import type {
  Action,
  AlbumCard,
  ArtistCard,
  BadgeBlock,
  BannerBlock,
  BoxBlock,
  ButtonBlock,
  Card,
  CheckboxBlock,
  CollapsibleBlock,
  ConfirmAction,
  CoverBlock,
  DatePickerBlock,
  DividerBlock,
  EmptyBlock,
  EmptyState,
  Field,
  FormScreen,
  GridBlock,
  GridScreen,
  IconBlock,
  IconButtonBlock,
  ImageBlock,
  ImageSource,
  ListBlock,
  ListScreen,
  MenuBlock,
  MenuEntry,
  Placed,
  PlayButtonBlock,
  PlaylistCard,
  ProgressBlock,
  ProseTextBlock,
  Row,
  SearchFieldBlock,
  SectionBlock,
  SegmentedBlock,
  SelectBlock,
  ShelfBlock,
  SkeletonBlock,
  SliderBlock,
  SongRow,
  SpacerBlock,
  SpriteBlock,
  StackBlock,
  StatusContent,
  SwitchBlock,
  TableBlock,
  TabsBlock,
  TextBlock,
  TextFieldBlock,
  TreeBlock,
  TreeNode,
  TreeScreen,
} from '../api/index'

// An extension's declared interface as an app draws it: the SDK's own shapes
// (api/ui.ts) with one more node, and with a handler wherever a node's
// interface holds an action. What a newer extension sends and the reader
// does not know is kept as an `unknown` node, drawn as "needs a newer app",
// so the rest of its page still shows. Shared by web, desktop and phone: no
// DOM.

/** A node the reader does not know, by the `type` it came with: an app draws
 * it as "needs a newer app". */
export interface UnknownNode {
  type: 'unknown'
  /** The `type` the node came with. */
  name: string
}

// ── handlers ─────────────────────────────────────────────────────────────────

/** A function of the extension's client code, by the id its mount gave it.
 * Written by the SDK's runtime alone; an app sends it back to that mount, as
 * an event, when the person uses the control. */
export interface HandlerRef {
  /** The function's id in its mount: a whole number from 1. */
  $handler: number
}

/** A question first, then a handler: what `confirmed` writes around a
 * function. */
export interface HandledConfirm extends Omit<ConfirmAction, 'action'> {
  /** What happens on yes. */
  action: Handled
}

/** What a control does, as an app reads it: an action, a function of the
 * extension's client code, or a question before either. */
export type Handled = Action | HandlerRef | HandledConfirm

/** A node interface with its actions read as handlers. */
type Drawn<Node> = {
  [Key in keyof Node]: Node[Key] extends Action | undefined ? Handled | Extract<Node[Key], undefined> : Node[Key]
}

/** A button of a banner or an empty state: a title and what it does. */
export interface HandledButton {
  /** The button's label. */
  title: string
  /** What choosing it does. */
  action: Handled
}

/** One entry of a menu, as an app draws it. */
export type DrawnMenuEntry = Drawn<MenuEntry>

/** What a list or a grid shows when it has nothing to show. */
export type DrawnEmptyState = Omit<EmptyState, 'button'> & { button?: HandledButton }

// ── rows, cards and a tree's nodes ───────────────────────────────────────────

/** One of Songstress's own rows and cards, named by library id. */
export type LibraryItem = SongRow | AlbumCard | ArtistCard | PlaylistCard

/** What stands at a row's start. */
export type DrawnLeading = IconBlock | ImageBlock | CoverBlock | SpriteBlock

/** What stands at a row's end. */
export type DrawnTrailing = TextBlock | BadgeBlock | IconBlock | ProgressBlock | DrawnSwitch | DrawnIconButton | DrawnButton

/** What a row and a tree's node hold beside their title, as an app draws them. */
interface DrawnRowParts {
  /** What choosing it does. */
  action?: Handled
  /** More to do with it. */
  menu?: DrawnMenuEntry[]
  /** What stands at its start. */
  leading?: DrawnLeading
  /** What stands at its end. */
  trailing?: DrawnTrailing
}

/** A row of the extension's own, as an app draws it. */
export type DrawnListRow = Omit<Row, keyof DrawnRowParts> & DrawnRowParts

/** A card of the extension's own, as an app draws it. */
export type DrawnMediaCard = Omit<Card, 'action' | 'menu'> & { action?: Handled; menu?: DrawnMenuEntry[] }

/** A card of a grid or a shelf. */
export type DrawnCard = DrawnMediaCard | LibraryItem | UnknownNode

/** A row of a list. */
export type DrawnRow = DrawnListRow | SongRow | UnknownNode

/** A node of a tree, and what it holds. */
export type DrawnNode = Omit<TreeNode, 'children' | keyof DrawnRowParts> & DrawnRowParts & { children?: DrawnTreeItem[] }
/** What a tree holds at one level: nodes, songs, and what an app does not know. */
export type DrawnTreeItem = DrawnNode | SongRow | UnknownNode

// ── blocks ───────────────────────────────────────────────────────────────────

/** A stack, its children as an app draws them. */
export type DrawnStack = Omit<StackBlock, 'children'> & { children: DrawnBlock[] }
/** A section, its children as an app draws them. */
export type DrawnSection = Omit<SectionBlock, 'children'> & { children: DrawnBlock[] }
/** A collapsible block, its children as an app draws them. */
export type DrawnCollapsible = Drawn<Omit<CollapsibleBlock, 'children'>> & { children: DrawnBlock[] }
/** A shelf, its cards as an app draws them. */
export type DrawnShelf = Omit<ShelfBlock, 'items'> & { items: DrawnCard[] }
/** A button, as an app draws it. */
export type DrawnButton = Drawn<ButtonBlock>
/** A menu button, its entries as an app draws them. */
export type DrawnMenu = Omit<MenuBlock, 'items'> & { items: DrawnMenuEntry[] }
/** A banner, its button as an app draws it. */
export type DrawnBanner = Omit<BannerBlock, 'button'> & { button?: HandledButton }

/** A grid block, its children as an app draws them. */
export type DrawnGridBlock = Omit<GridBlock, 'children'> & { children: DrawnBlock[] }
/** A box, its children as an app draws them. */
export type DrawnBox = Omit<BoxBlock, 'children'> & { children: DrawnBlock[] }
/** One tab of a `tabs` block, its blocks as an app draws them. */
export type DrawnTab = Omit<TabsBlock['tabs'][number], 'children'> & { children: DrawnBlock[] }
/** A `tabs` block, its tabs as an app draws them. */
export type DrawnTabs = Omit<TabsBlock, 'tabs' | 'onSelect'> & { tabs: DrawnTab[]; onSelect?: Handled }
/** An empty state as a block, its button as an app draws it. */
export type DrawnEmpty = Omit<EmptyBlock, 'button'> & { button?: HandledButton }
/** A button that shows an icon alone, as an app draws it. */
export type DrawnIconButton = Drawn<IconButtonBlock>
/** A switch, as an app draws it. */
export type DrawnSwitch = Drawn<SwitchBlock>
/** A checkbox, as an app draws it. */
export type DrawnCheckbox = Drawn<CheckboxBlock>
/** A slider, as an app draws it. */
export type DrawnSlider = Drawn<SliderBlock>
/** A select, as an app draws it. */
export type DrawnSelect = Drawn<SelectBlock>
/** A segmented control, as an app draws it. */
export type DrawnSegmented = Drawn<SegmentedBlock>
/** A text field, as an app draws it. */
export type DrawnTextField = Drawn<TextFieldBlock>
/** A search field, as an app draws it. */
export type DrawnSearchField = Drawn<SearchFieldBlock>
/** A date picker, as an app draws it. */
export type DrawnDatePicker = Drawn<DatePickerBlock>
/** A list block, its rows as an app draws them. */
export type DrawnListBlock = Omit<ListBlock, 'items' | 'empty'> & { items: DrawnRow[]; empty?: DrawnEmptyState }
/** A row of a table, as an app draws it. */
export type DrawnTableRow = Omit<TableBlock['rows'][number], 'action'> & { action?: Handled }
/** A table, its rows as an app draws them. */
export type DrawnTable = Omit<TableBlock, 'rows' | 'empty'> & { rows: DrawnTableRow[]; empty?: DrawnEmptyState }
/** A tree block, its nodes as an app draws them. */
export type DrawnTreeBlock = Omit<TreeBlock, 'nodes' | 'onExpand'> & { nodes: DrawnTreeItem[]; onExpand?: Handled }

/** A canvas: pixels the extension's client code draws. It exists in a
 * mounted tree alone: its `draw` is a function. Its `width` is its own, in
 * points: left out, it is across its parent. */
export interface DrawnCanvas extends Omit<Placed, 'width'> {
  /** Always `"canvas"`: which kind this is. */
  type: 'canvas'
  /** Its height, in points, from 32 to 720. */
  height: number
  /** Its width, in points, from 32 to 720. Left out, across its parent. */
  width?: number
  /** What it draws with. Left out, "2d". */
  context?: '2d' | 'webgl2'
  /** Whether it is still under reduced motion (`essential`). Left out, "decorative". */
  motion?: 'decorative' | 'essential'
  /** What it shows, for people who do not see it. */
  description: string
  /** The function that draws a frame. */
  draw: HandlerRef
  /** The function told of the pointer over it. */
  onPointer?: HandlerRef
}

/** What a detail page, a section and a panel are built from. */
export type DrawnBlock =
  | DrawnStack
  | DrawnSection
  | DrawnCollapsible
  | DrawnShelf
  | TextBlock
  | IconBlock
  | ImageBlock
  | BadgeBlock
  | ProgressBlock
  | DrawnBanner
  | DividerBlock
  | SpacerBlock
  | DrawnButton
  | DrawnMenu
  | LibraryItem
  | DrawnGridBlock
  | DrawnBox
  | DrawnTabs
  | ProseTextBlock
  | SpriteBlock
  | CoverBlock
  | DrawnEmpty
  | SkeletonBlock
  | DrawnIconButton
  | DrawnSwitch
  | DrawnCheckbox
  | DrawnSlider
  | DrawnSelect
  | DrawnSegmented
  | DrawnTextField
  | DrawnSearchField
  | DrawnDatePicker
  | DrawnListBlock
  | DrawnTable
  | DrawnTreeBlock
  | PlayButtonBlock
  | DrawnMediaCard
  | DrawnCanvas
  | UnknownNode

// ── screens ──────────────────────────────────────────────────────────────────

/** A field of a form. */
export type DrawnField = Field | UnknownNode

/** A list screen, its rows as an app draws them. */
export type DrawnList = Omit<ListScreen, 'sections' | 'empty'> & {
  sections: { title?: string; items: DrawnRow[] }[]
  empty?: DrawnEmptyState
}
/** A grid screen, its cards as an app draws them. */
export type DrawnGrid = Omit<GridScreen, 'sections' | 'empty'> & {
  sections: { title?: string; items: DrawnCard[] }[]
  empty?: DrawnEmptyState
}
/** A detail screen: blocks, top to bottom. */
export interface DrawnDetail {
  type: 'detail'
  /** Its blocks, top to bottom. */
  children: DrawnBlock[]
}
/** A form screen, its fields as an app draws them. */
export type DrawnForm = Omit<FormScreen, 'sections'> & {
  sections: { title?: string; footer?: string; fields: DrawnField[] }[]
}

/** A tree screen, its nodes as an app draws them. */
export type DrawnTree = Omit<TreeScreen, 'nodes' | 'empty'> & { nodes: DrawnTreeItem[]; empty?: DrawnEmptyState }

/** What a whole page is. */
export type DrawnScreen = DrawnList | DrawnGrid | DrawnDetail | DrawnForm | DrawnTree | UnknownNode

/** A picture as the server hands it over: an address on the web comes with
 * the server's signature (`sig`), the one its image route asks for, so the
 * route fetches only what one of the extension's trees named; one of the
 * extension's files with the digest of the file it found for the member
 * looking (`sha256`). */
export type SignedImage = ImageSource & { sig?: string; sha256?: string }

/** What a panel shows inside one of Songstress's own screens. */
export interface DrawnPanel {
  /** Its blocks, top to bottom. */
  children: DrawnBlock[]
}

/** What a status item shows in the player, as an app draws it. */
export type DrawnStatus = Omit<StatusContent, 'action'> & { action?: Handled }

/** One of the package's own images, as the extension's entry in the server's
 * contributions list names it: what a reader checks a sprite's frames
 * against. */
export interface AssetSize {
  /** Its path in the package, as `contributes.assets` declares it. */
  path: string
  /** Its width, in pixels. */
  width: number
  /** Its height, in pixels. */
  height: number
}

/** Why a tree is not drawn at all: it is over one of `UI_CAPS`, or it is
 * not a tree. */
export type Refusal = 'too-large' | 'unreadable'

/** A tree as an app read it: the tree it draws, or why it draws none. */
export type TreeRead<Tree> = { ok: true; tree: Tree } | { ok: false; reason: Refusal }
