import type {
  Action,
  BadgeBlock,
  BannerBlock,
  Block,
  BoxBlock,
  ButtonBlock,
  Card,
  CheckboxBlock,
  CollapsibleBlock,
  CoverBlock,
  DatePickerBlock,
  DividerBlock,
  EmptyBlock,
  GridBlock,
  IconBlock,
  IconButtonBlock,
  ImageBlock,
  ListBlock,
  MenuBlock,
  MenuEntry,
  Placed,
  PlayButtonBlock,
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
  SpacerBlock,
  SpriteBlock,
  StackBlock,
  SwitchBlock,
  TableBlock,
  TableCell,
  TabsBlock,
  TextBlock,
  TextFieldBlock,
  TreeBlock,
  TreeNode,
} from '../../api/ui'
import type { Awaitable } from '../../api/common'
import type { CanvasFrame } from '../protocol'
import type { IconName } from '../../manifest/types.generated'

// The types of songstress/ui's components: what JSX takes. A node's props as
// section 1 of the design has them, with a function allowed wherever a
// handler stands in client code, and the few props that differ (a button's
// `onPress` is its node's `action`). Nothing here names Preact.

declare const element: unique symbol

/** What a component of `songstress/ui` makes: an element of a tree. Opaque:
 * nothing but a component makes one. A renderer may answer one in place of a
 * hand-written tree. */
export interface UiElement {
  readonly [element]: true
}

declare const sdk: unique symbol

/** One of Songstress's components. On the server none of their props takes
 * a function (`songstress/ui/server`'s JSX); an author's own component keeps
 * its function props there. */
export type SdkComponent<Props> = ((props: Props) => UiElement) & { readonly [sdk]: true }

/** What a component holds as children, and what one may answer: an
 * element, text, a hand-written node, nothing, or a list of these. */
export type UiNode = UiElement | Block | Row | Card | TreeNode | string | number | boolean | null | undefined | readonly UiNode[]

/**
 * A function of the extension's client code: called in its worker when the
 * person presses, types or slides. It may answer an action, which the app
 * then carries out as it carries out a command's outcome.
 */
export type HandlerFunction<Payload = void> = (payload: Payload) => Awaitable<Action | void>

/** What a control does: an action anywhere, a function in client code only. */
export type Handler<Payload = void> = Action | HandlerFunction<Payload>

/** What every component takes beside its own props: how it takes its
 * parent's room. Its name among its siblings is the JSX `key`. */
export type Placement = Omit<Placed, 'key'>

/** A node's props without its kind and its key. */
type Own<Node, Left extends keyof Node = never> = Omit<Node, 'type' | 'key' | Left>

// ── layout ───────────────────────────────────────────────────────────────────

/** A `Stack`'s or an `HStack`'s props. */
export interface StackProps extends Own<StackBlock, 'children' | 'direction'> {
  /** What it holds, in order. */
  children?: UiNode
}

/** A `Grid`'s props. */
export interface GridProps extends Own<GridBlock, 'children'> {
  /** What it holds, row by row. */
  children?: UiNode
}

/** A `Box`'s props. */
export interface BoxProps extends Own<BoxBlock, 'children'> {
  /** What it holds, top to bottom. */
  children?: UiNode
}

/** A `Section`'s props. */
export interface SectionProps extends Own<SectionBlock, 'children'> {
  /** What it holds. */
  children?: UiNode
}

/** A `Spacer`'s props. */
export type SpacerProps = Own<SpacerBlock>

/** A `Divider`'s props. */
export type DividerProps = Own<DividerBlock>

/** A `Collapsible`'s props. */
export interface CollapsibleProps extends Own<CollapsibleBlock, 'children' | 'onChange'> {
  /** Told `true` or `false` when the person opens or closes it. */
  onChange?: Handler<boolean>
  /** What it holds, shown open. */
  children?: UiNode
}

/** A `Tabs`'s props: its tabs are its children, each a `Tab`. */
export interface TabsProps extends Own<TabsBlock, 'tabs' | 'onSelect'> {
  /** Told the `id` of the tab the person chose. */
  onSelect?: Handler<string>
  /** Its tabs: `Tab` elements. */
  children?: UiNode
}

/** A `Tab`'s props: one tab of a `Tabs`. */
export interface TabProps {
  /** Unique in its `Tabs`, at most 40 characters. */
  id: string
  /** Its title on the switcher, at most 40 characters. */
  title: string
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** What it shows. */
  children?: UiNode
}

// ── content ──────────────────────────────────────────────────────────────────

/** A `Text`'s props: its words are its children joined, or `text`. */
export interface TextProps extends Own<TextBlock, 'text'> {
  /** The words, when there are no children. */
  text?: string
  /** The words. */
  children?: UiNode
}

/** A `ProseText`'s props: its blocks are `blocks`, or its children's text
 * a block a line, as the prose format has it (a list item on a line of its
 * own is a list item; a blank line is no block). */
export interface ProseTextProps extends Own<ProseTextBlock, 'blocks'> {
  /** The blocks: paragraphs, headings, list items. */
  blocks?: string[]
  /** The blocks, as one text with each on a line of its own. */
  children?: UiNode
}

/** A `Glyph`'s props. */
export type GlyphProps = Own<IconBlock>
/** An `Image`'s props. */
export type ImageProps = Own<ImageBlock>
/** A `Sprite`'s props. */
export type SpriteProps = Own<SpriteBlock>
/** A `Cover`'s props. */
export type CoverProps = Own<CoverBlock>
/** A `Progress`'s props. */
export type ProgressProps = Own<ProgressBlock>
/** A `Skeleton`'s props. */
export type SkeletonProps = Own<SkeletonBlock>

/** A `Badge`'s props: its words are its children joined, or `text`. */
export interface BadgeProps extends Own<BadgeBlock, 'text'> {
  /** The words, when there are no children. */
  text?: string
  /** The words. */
  children?: UiNode
}

/** A `Callout`'s props: its button is `buttonTitle` and `onPress`. */
export interface CalloutProps extends Own<BannerBlock, 'button'> {
  /** The button's label. */
  buttonTitle?: string
  /** What the button does. */
  onPress?: Handler
}

/** An `Empty`'s props: its button is `buttonTitle` and `onPress`. */
export interface EmptyProps extends Own<EmptyBlock, 'button'> {
  /** The button's label. */
  buttonTitle?: string
  /** What the button does. */
  onPress?: Handler
}

// ── controls ─────────────────────────────────────────────────────────────────

/** A `Button`'s props. Its look is `emphasis`; vocabulary 2's `style` is
 * left out. */
export interface ButtonProps extends Own<ButtonBlock, 'action' | 'style'> {
  /** What pressing it does. */
  onPress: Handler
}

/** An `IconButton`'s props. */
export interface IconButtonProps extends Own<IconButtonBlock, 'action'> {
  /** What pressing it does. */
  onPress: Handler
}

/** A `Menu`'s props: its entries are its children, each a `MenuOption`. */
export interface MenuProps extends Own<MenuBlock, 'items'> {
  /** Its entries: `MenuOption` elements. */
  children?: UiNode
}

/** A `MenuOption`'s props. */
export interface MenuOptionProps extends Omit<MenuEntry, 'action'> {
  /** What choosing it does. */
  onSelect: Handler
}

/** A `Switch`'s props. */
export interface SwitchProps extends Own<SwitchBlock, 'onChange'> {
  /** Told whether it is now on. */
  onChange?: Handler<boolean>
}

/** A `Checkbox`'s props. */
export interface CheckboxProps extends Own<CheckboxBlock, 'onChange'> {
  /** Told whether it is now ticked. */
  onChange?: Handler<boolean>
}

/** A `Slider`'s props. */
export interface SliderProps extends Own<SliderBlock, 'onChange'> {
  /** Told where it now stands. */
  onChange?: Handler<number>
}

/** A `Select`'s props. */
export interface SelectProps extends Own<SelectBlock, 'onChange'> {
  /** Told the `value` of the option chosen. */
  onChange?: Handler<string>
}

/** A `Segmented`'s props. */
export interface SegmentedProps extends Own<SegmentedBlock, 'onChange'> {
  /** Told the `value` of the option chosen. */
  onChange?: Handler<string>
}

/** A `TextInput`'s props: the `text-field` node. */
export interface TextInputProps extends Own<TextFieldBlock, 'onChange' | 'onSubmit'> {
  /** Told what it holds as the person types. */
  onChange?: Handler<string>
  /** Told what it holds when the person presses Return in a single line. */
  onSubmit?: Handler<string>
}

/** A `SearchField`'s props. */
export interface SearchFieldProps extends Own<SearchFieldBlock, 'onChange' | 'onSubmit'> {
  /** Told what it holds as the person types. */
  onChange?: Handler<string>
  /** Told what it holds when the person submits it. */
  onSubmit?: Handler<string>
}

/** A `DatePicker`'s props. */
export interface DatePickerProps extends Own<DatePickerBlock, 'onChange'> {
  /** Told the day chosen, as YYYY-MM-DD. */
  onChange?: Handler<string>
}

// ── collections ──────────────────────────────────────────────────────────────

/** A `List`'s props: its rows are its children (`ListItem`, `SongItem`, or
 * hand-written rows). */
export interface ListProps extends Own<ListBlock, 'items' | 'empty'> {
  /** What it says with no rows. Left out, "Nothing here yet". */
  emptyTitle?: string
  /** A sentence more, with no rows. */
  emptyText?: string
  /** An icon, with no rows. */
  emptyIcon?: IconName
  /** Its rows. */
  children?: UiNode
}

/** What a `ListItem` and a `TreeItem` share beside their node's props. */
interface ItemParts {
  /** What pressing it does. */
  onPress?: Handler
  /** What stands at its start: one `Glyph`, `Image`, `Cover` or `Sprite`. */
  leading?: UiNode
  /** What stands at its end: one `Text`, `Badge`, `Glyph`, `Progress`,
   * `Switch`, `IconButton` or `Button`. */
  trailing?: UiNode
  /** A short word at its end: one `Badge`. */
  badge?: UiNode
  /** More to do with it: `MenuOption` elements. */
  menu?: UiNode
}

/** A `ListItem`'s props: a `row` node. */
export interface ListItemProps extends Own<Row, 'action' | 'menu' | 'leading' | 'trailing' | 'badge'>, ItemParts {}

/** A `TreeItem`'s props: a tree's `node`; its children are the nodes under
 * it (`TreeItem`, `SongItem`). */
export interface TreeItemProps extends Own<TreeNode, 'action' | 'menu' | 'leading' | 'trailing' | 'badge' | 'children'>, ItemParts {
  /** The nodes under it. Children that draw nothing (an empty list, `null`)
   * are none: an `expandable` node whose nodes are not loaded yet opens. */
  children?: UiNode
}

/** A row of a `Table`. */
export interface TableRow {
  /** Unique in the table. A row with none is drawn by no app, and the SDK's log says which (API 0.1.17). */
  id: string
  /** One cell a column; a string or a number is a `text` cell. */
  cells: (TableCell | string | number)[]
  /** What pressing the row does. */
  onPress?: Handler
}

/** A `Table`'s props. */
export interface TableProps extends Own<TableBlock, 'rows'> {
  /** The rows, at most 200. */
  rows: TableRow[]
}

/** A `Tree`'s props: its top nodes are its children (`TreeItem`, `SongItem`). */
export interface TreeProps extends Own<TreeBlock, 'nodes' | 'onExpand'> {
  /** Told `{ id, open }` when the person opens or closes a node. The app
   * keeps what the person chose: a node's `open` is how it stands at first,
   * and a later tree's `open` does not take the choice back. */
  onExpand?: Handler<{ id: string; open: boolean }>
  /** Its top nodes. */
  children?: UiNode
}

/** A `Shelf`'s props: its cards are its children (`MediaCard`, `SongItem`,
 * `AlbumItem`, `ArtistItem`, `PlaylistItem`). */
export interface ShelfProps extends Own<ShelfBlock, 'items'> {
  /** Its cards, side by side. */
  children?: UiNode
}

/** A `MediaCard`'s props: a `card` node. */
export interface MediaCardProps extends Own<Card, 'action' | 'menu'> {
  /** What pressing it does. */
  onPress?: Handler
  /** Its menu: `MenuOption` elements. */
  menu?: UiNode
}

/** The props of a `SongItem`, an `AlbumItem`, an `ArtistItem` or a
 * `PlaylistItem`: something of the library, by its id. */
export interface LibraryItemProps extends Placement {
  /** Its library id. */
  id: string
}

/** A `PlayButton`'s props. */
export type PlayButtonProps = Own<PlayButtonBlock>

// ── canvas ───────────────────────────────────────────────────────────────────

declare global {
  /** A 2D drawing context of a canvas in a worker: its members come from the
   * `webworker` library, which a project that draws adds
   * (`"songstress/sandbox/canvas"` in its tsconfig.json's `types`). */
  interface OffscreenCanvasRenderingContext2D {}
  /** A WebGL 2 context: its members come from the same library. */
  interface WebGL2RenderingContext {}
}

/** The pointer over a canvas, as its `onPointer` is told. */
export interface CanvasPointer {
  /** What happened. */
  kind: 'down' | 'move' | 'up' | 'cancel' | 'enter' | 'leave'
  /** From the canvas's left, in points. */
  x: number
  /** From the canvas's top, in points. */
  y: number
  /** The buttons held, as a pointer event's `buttons`. */
  buttons: number
  /** What points. */
  pointer: 'mouse' | 'touch' | 'pen'
}

/** What every canvas takes. */
interface CanvasBase {
  /** In a horizontal stack, it takes the room left over. */
  grow?: boolean
  /** Its height, in points, from 32 to 720: a canvas has no content to size itself by. */
  height: number
  /** Its width, in points, from 32 to 720. Left out, across its parent. */
  width?: number
  /** `essential` keeps it moving under reduced motion; left out, it is decoration and stops there. */
  motion?: 'decorative' | 'essential'
  /** What it shows, for people who do not see it. */
  description: string
  /** Told of the pointer over it; without it the canvas takes no pointer, and a press falls to what is under it. */
  onPointer?: (pointer: CanvasPointer) => void
}

/** A `Canvas`'s props: a 2D canvas (the default) or a WebGL 2 one, and the
 * function that draws each frame. The canvas is clear at the start of every
 * `draw`: draw the whole picture each time. */
export type CanvasProps =
  | (CanvasBase & {
      /** Left out, "2d". */
      context?: '2d'
      /** Draws one frame, in points (the context is already scaled to the device's pixels). */
      draw: (context: OffscreenCanvasRenderingContext2D, frame: CanvasFrame) => void
    })
  | (CanvasBase & {
      /** WebGL 2. */
      context: 'webgl2'
      /** Draws one frame, in the drawing buffer's pixels (`frame.pixelRatio` of them a point). */
      draw: (context: WebGL2RenderingContext, frame: CanvasFrame) => void
    })
