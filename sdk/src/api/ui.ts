// Declared interface: what an extension draws, said as data. A page, a
// panel or a status item is a tree of the components below; each app draws
// the tree with its own controls, in its own design, so one page works on
// the web, on the desktop and on a phone.
//
// A tree is JSON and nothing else: no function, no script, no markup, no
// style. Colour is said by meaning (`tone`), size by a few named steps. An
// extension draws inside the places given to it, never over Songstress's own.
// What happens on a tap is an action (the end of this file), also data: some
// actions ask the person something (a pick, a line of text, a yes) and hand
// the answer to a command.
//
// The apps cap a tree's size, depth and number of rows, and how often it may
// be redrawn; a tree over a cap is not drawn.

import type { IconName } from '../manifest/types.generated'
import type { Awaitable, Disposable } from './common'
import type { ForUser } from './data'
import type { ClientInfo } from './host'
import type { Album, Artist, LibraryType, Playlist, Song } from './library'
import type { UiElement } from '../ui/components/types'

/** Colour by what it means; the theme decides what it looks like. */
export type Tone = 'default' | 'muted' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

/** A step of size. */
export type Size = 'small' | 'medium' | 'large'

/** A step of room, between things (`gap`) or inside one (`padding`). `Size`'s
 * three are among them; each app has its own measure for each step. */
export type Space = 'none' | 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'

/** How much a button asks to be seen: the app's own primary, secondary, quiet
 * and destructive buttons. */
export type Emphasis = 'primary' | 'secondary' | 'quiet' | 'danger'

/** Across its parent (`fill`), or as wide as what it holds (`hug`). */
export type Width = 'fill' | 'hug'

/** A picture: the cover of something in the library, an image on the web
 * (which the app fetches through the server and never from the device), one
 * of the package's own images, by its path in `contributes.assets`, or an
 * image of the extension's files (`storage.files`), by its name: the viewing
 * member's own, else the extension's. A file that is no image, or that is not
 * there, is drawn as an empty frame. */
export type ImageSource = { cover: LibraryType; id: string } | { url: string } | { asset: string } | { file: string }

/** What every block may also say: its name among its siblings, and how it
 * takes the room of its parent. */
export interface Placed {
  /** Names the block among its siblings, so that it keeps its place, its
   * focus and what the person typed when the blocks around it change. At
   * most 64 characters. In JSX it is the element's `key`. */
  key?: string
  /** In a horizontal stack, it takes the room left over. Elsewhere it does
   * nothing. */
  grow?: boolean
  /** Across its parent, or as wide as what it holds. Left out, the block's
   * own way. */
  width?: Width
}

// ── Songstress's own rows and cards, by library id ───────────────────────────
// They are drawn exactly as Songstress draws them elsewhere, with their own
// menus and their own behaviour on a tap.

/** A song of the library, drawn as Songstress draws it, with its own menu. */
export interface SongRow extends Placed {
  /** Always `"song"`: which kind this is. */
  type: 'song'
  /** The song's library id. */
  songId: string
}

/** An album of the library, drawn as Songstress draws it, with its own menu. */
export interface AlbumCard extends Placed {
  /** Always `"album"`: which kind this is. */
  type: 'album'
  /** The album's library id. */
  albumId: string
}

/** An artist of the library, drawn as Songstress draws them, with their own menu. */
export interface ArtistCard extends Placed {
  /** Always `"artist"`: which kind this is. */
  type: 'artist'
  /** The artist's library id. */
  artistId: string
}

/** A playlist of the library, drawn as Songstress draws it. */
export interface PlaylistCard extends Placed {
  /** Always `"playlist"`: which kind this is. */
  type: 'playlist'
  /** The playlist's library id. */
  playlistId: string
}

// ── rows and cards of the extension's own ────────────────────────────────────

/** One entry of a menu. */
export interface MenuEntry {
  /** Its label. */
  title: string
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** What it does. */
  action: Action
  /** It deletes or cannot be undone: drawn as such. */
  destructive?: boolean
}

/** A row of a list. */
export interface Row {
  /** Always `"row"`: which kind this is. */
  type: 'row'
  /** Unique among the rows of its list. A row with none is drawn by no app, and the SDK's log says which (API 0.1.17). */
  id: string
  /** Its title. */
  title: string
  /** A line under the title. */
  subtitle?: string
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** A picture beside it. */
  image?: ImageSource
  /** A short word at the row's end. */
  badge?: BadgeBlock
  /** What choosing it does. */
  action?: Action
  /** More to do with the row. */
  menu?: MenuEntry[]
  /** Names the row among its list's, so that it keeps its place and its
   * controls' state when the list reorders. At most 64 characters. */
  key?: string
  /** What stands at the row's start, in place of its picture. */
  leading?: IconBlock | ImageBlock | CoverBlock | SpriteBlock
  /** What stands at the row's end, before its menu: a word, a badge, an icon,
   * a progress, a switch or a button. */
  trailing?: TextBlock | BadgeBlock | IconBlock | ProgressBlock | SwitchBlock | IconButtonBlock | ButtonBlock
  /** Shown, but it cannot be chosen. */
  disabled?: boolean
}

/** A card of a grid or a shelf, or among blocks. */
export interface Card extends Placed {
  /** Always `"card"`: which kind this is. */
  type: 'card'
  /** Unique among the cards beside it. A card with none is drawn by no app, and the SDK's log says which (API 0.1.17). */
  id: string
  /** Its title. */
  title: string
  /** A line under the title. */
  subtitle?: string
  /** Its picture. */
  image?: ImageSource
  /** What choosing it does. */
  action?: Action
  /** Its menu. */
  menu?: MenuEntry[]
}

// ── blocks: what a detail page, a section or a panel is built from ───────────

/** Blocks beside or under one another. */
export interface StackBlock extends Placed {
  /** Always `"stack"`: which kind this is. */
  type: 'stack'
  /** Left out, "vertical". */
  direction?: 'vertical' | 'horizontal'
  /** Room between its children. Left out, "medium". */
  gap?: Space
  /** Room inside it, around its children. Left out, "none". */
  padding?: Space
  /** How its children line up across it. */
  align?: 'start' | 'center' | 'end' | 'stretch'
  /** How its children share the room along it. Left out, "start". */
  justify?: 'start' | 'center' | 'end' | 'between'
  /** Whether a horizontal stack's children go on to a new line when they do
   * not fit. Left out, true. */
  wrap?: boolean
  /** What it holds, in order. */
  children: Block[]
}

/** Blocks under a heading. */
export interface SectionBlock extends Placed {
  /** Always `"section"`: which kind this is. */
  type: 'section'
  /** The section's heading. */
  title?: string
  /** A line of help under the section. */
  footer?: string
  /** What it holds. */
  children: Block[]
}

/** Words, in one of six styles. */
export interface TextBlock extends Placed {
  /** Always `"text"`: which kind this is. */
  type: 'text'
  /** The words. */
  text: string
  /** Left out, "body". `label` is a control's label; `code` is text in a
   * monospace face, its spaces and line ends kept: the web and the desktop
   * scroll a long line sideways in its own width, a phone wraps it. */
  style?: 'title' | 'heading' | 'body' | 'caption' | 'label' | 'code'
  /** Their colour, by meaning. */
  tone?: Tone
  /** Cut to this many lines, from 1 to 6. Left out, all of it shows. */
  lines?: number
}

/** An icon from Songstress's icon set. */
export interface IconBlock extends Placed {
  /** Always `"icon"`: which kind this is. */
  type: 'icon'
  /** The icon's name, from Songstress's icon set. */
  name: IconName
  /** Its colour, by meaning. */
  tone?: Tone
  /** How large. Left out, "medium". */
  size?: Size
}

/** A picture: a cover from the library, an address the app fetches through
 * the server, or one of the package's own images. */
export interface ImageBlock extends Placed {
  /** Always `"image"`: which kind this is. */
  type: 'image'
  /** Where the picture comes from. */
  source: ImageSource
  /** What the image shows, for people who do not see it. */
  description: string
  /** Its shape: square, wide or a circle. */
  shape?: 'square' | 'wide' | 'circle'
}

/** A short word in a pill. */
export interface BadgeBlock extends Placed {
  /** Always `"badge"`: which kind this is. */
  type: 'badge'
  /** A word or two. */
  text: string
  /** Its colour, by meaning. */
  tone?: Tone
}

/** A bar or a ring that shows how far something has got. */
export interface ProgressBlock extends Placed {
  /** Always `"progress"`: which kind this is. */
  type: 'progress'
  /** From 0 to 1. Left out, it shows that something is going on without
   * saying how far it is. */
  value?: number
  /** What it measures. */
  label?: string
  /** A bar across, or a ring. Left out, "bar". */
  variant?: 'bar' | 'ring'
}

/** A notice across the page. */
export interface BannerBlock extends Placed {
  /** Always `"banner"`: which kind this is. */
  type: 'banner'
  /** Its colour, by meaning. */
  tone: 'info' | 'success' | 'warning' | 'danger'
  /** What the banner says. */
  title: string
  /** A sentence more. */
  text?: string
  /** One thing to do about it. */
  button?: { title: string; action: Action }
}

/** A line between blocks. */
export interface DividerBlock extends Placed {
  /** Always `"divider"`: which kind this is. */
  type: 'divider'
}

/** Room between blocks. */
export interface SpacerBlock extends Placed {
  /** Always `"spacer"`: which kind this is. */
  type: 'spacer'
  /** How much room. */
  size?: Size
}

/** Blocks a tap opens and closes. */
export interface CollapsibleBlock extends Placed {
  /** Always `"collapsible"`: which kind this is. */
  type: 'collapsible'
  /** What shows while it is closed. */
  title: string
  /** Open at first; with `onChange`, open exactly when this says. */
  open?: boolean
  /** Told `true` or `false` when the person opens or closes it. With it,
   * `open` is what the extension says; without it the app keeps the state. */
  onChange?: Action
  /** What it holds, shown open. */
  children: Block[]
}

/** A button that does an action. */
export interface ButtonBlock extends Placed {
  /** Always `"button"`: which kind this is. */
  type: 'button'
  /** The button's label. */
  title: string
  /** What choosing it does. */
  action: Action
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** Vocabulary 2's way of saying how it looks; `emphasis` wins when both are
   * there (`destructive` reads as `danger`). */
  style?: 'primary' | 'secondary' | 'destructive'
  /** How much it asks to be seen. Left out, from `style`, else "secondary".
   * A page has at most one primary button. */
  emphasis?: Emphasis
  /** Work it started is going on: it shows a spinner and cannot be chosen. */
  busy?: boolean
  /** Shown, but it cannot be chosen. */
  disabled?: boolean
}

/** A button that opens a menu. */
export interface MenuBlock extends Placed {
  /** Always `"menu"`: which kind this is. */
  type: 'menu'
  /** The menu button's label. */
  title: string
  /** The menu button's icon. */
  icon?: IconName
  /** What the menu offers. */
  items: MenuEntry[]
}

/** A row of cards that scrolls sideways, under a heading. */
export interface ShelfBlock extends Placed {
  /** Always `"shelf"`: which kind this is. */
  type: 'shelf'
  /** The shelf's heading. */
  title: string
  /** What it holds, side by side. */
  items: (Card | SongRow | AlbumCard | ArtistCard | PlaylistCard)[]
}

// ── blocks of vocabulary 3 ───────────────────────────────────────────────────
// An app that draws them says `ui` 3 in `ClientInfo`; an older one draws each
// as "needs a newer app", and the blocks beside it as usual.

/** Blocks in columns. */
export interface GridBlock extends Placed {
  /** Always `"grid"`: which kind this is. */
  type: 'grid'
  /** How many columns, or as many as fit (`"auto"`). A number is the most:
   * at a phone's width a grid shows two. Left out, "auto". */
  columns?: 2 | 3 | 4 | 5 | 6 | 'auto'
  /** Room between its cells. Left out, "medium". */
  gap?: Space
  /** Room inside it. Left out, "none". */
  padding?: Space
  /** What it holds, row by row. */
  children: Block[]
}

/** A surface around blocks, top to bottom: none, the app's card, or a quiet
 * inset. A card is never drawn inside another card. */
export interface BoxBlock extends Placed {
  /** Always `"box"`: which kind this is. */
  type: 'box'
  /** Left out, "plain". */
  variant?: 'plain' | 'card' | 'inset'
  /** Room inside it. Left out, none for plain, the app's own for card and inset. */
  padding?: Space
  /** Room between its children. Left out, "medium". */
  gap?: Space
  /** How its children line up across it. Left out, "stretch". */
  align?: 'start' | 'center' | 'end' | 'stretch'
  /** What it holds, top to bottom. */
  children: Block[]
}

/** One of several groups of blocks, chosen by a switcher above them. */
export interface TabsBlock extends Placed {
  /** Always `"tabs"`: which kind this is. */
  type: 'tabs'
  /** The tabs, two to six; a tab whose `id` or `title` repeats an earlier
   * one's is left out. */
  tabs: { id: string; title: string; icon?: IconName; children: Block[] }[]
  /** The `id` of the tab shown. Left out, the first. */
  value?: string
  /** Told the `id` of the tab the person chose. With it, the tab shown is
   * `value`; without it the app keeps the choice, starting at `value`. */
  onSelect?: Action
}

/** Paragraphs, lists and emphasis, in the manifest's prose format
 * (`songstress/prose`). */
export interface ProseTextBlock extends Placed {
  /** Always `"prose"`: which kind this is. */
  type: 'prose'
  /** The paragraphs, at most 16. */
  blocks: string[]
}

/** One animation of a sprite: a row of its image, played. */
export interface SpriteAnimation {
  /** The row of frames, from 0. */
  row: number
  /** How many frames of the row, from its left. */
  frames: number
  /** Frames a second, from 1 to 30. Left out, the sprite's own `rate`. */
  rate?: number
  /** How long each frame shows, in milliseconds (16 to 10,000), one for each
   * of its `frames`: a frame of its own length, as a pet's moves have. Given,
   * `rate` is not read; a list of another length is left out. */
  durations?: number[]
  /** Whether it plays again from its first frame. Left out, true. */
  loop?: boolean
}

/** One row of an image of frames, played: one of the package's own images
 * (`contributes.assets`), every frame the same size. */
export interface SpriteBlock extends Placed {
  /** Always `"sprite"`: which kind this is. */
  type: 'sprite'
  /** The image: one of the package's own by its path in
   * `contributes.assets`, or one of the extension's files by its name (a pet
   * a member added), as `ImageSource` finds it. */
  source: { asset: string } | { file: string }
  /** A frame's width, in the image's own pixels, from 1 to 256. */
  frameWidth: number
  /** A frame's height, in the image's own pixels, from 1 to 256. */
  frameHeight: number
  /** How many frames of the row it plays, from 1 to 64. */
  frames: number
  /** The row of frames, from 0. Left out, 0. */
  row?: number
  /** Frames a second, from 1 to 30. Left out, 8. */
  rate?: number
  /** How long each frame shows, in milliseconds (16 to 10,000), one for each
   * of its `frames`. Given, `rate` is not read; a list of another length is
   * left out. */
  durations?: number[]
  /** Whether it plays again from its first frame. Left out, true. With
   * `false` it stops on its last frame, or goes on to `then`. */
  loop?: boolean
  /** What plays once this animation ends: "wave once, then idle". */
  then?: SpriteAnimation
  /** `false` holds the first frame. Left out, true. */
  playing?: boolean
  /** How wide it is drawn. Left out, "medium". */
  size?: Size
  /** What it shows, for people who do not see it. Left out, it is
   * decoration, hidden from screen readers. */
  description?: string
}

/** The cover of something in the library, as the app draws covers. */
export interface CoverBlock extends Placed {
  /** Always `"cover"`: which kind this is. */
  type: 'cover'
  /** What it is the cover of. */
  of: LibraryType
  /** Its library id. */
  id: string
  /** How large. Left out, "medium". */
  size?: Size
  /** What it shows, for people who do not see it. Left out, it is
   * decoration beside words that say the same. */
  description?: string
}

/** The app's "nothing here" state, as a block. */
export interface EmptyBlock extends Placed {
  /** Always `"empty"`: which kind this is. */
  type: 'empty'
  /** What it says. */
  title: string
  /** A sentence more. */
  text?: string
  /** An icon from Songstress's icon set. Left out, "list". */
  icon?: IconName
  /** A button that does something about it. */
  button?: { title: string; action: Action }
}

/** The app's placeholder while something loads. */
export interface SkeletonBlock extends Placed {
  /** Always `"skeleton"`: which kind this is. */
  type: 'skeleton'
  /** What is on its way. Left out, "text". */
  shape?: 'text' | 'row' | 'card' | 'image'
  /** How many lines, rows, cards or images, from 1 to 10. Left out, 3 for
   * text and rows, 1 for a card or an image. */
  count?: number
}

/** A button that shows an icon alone. */
export interface IconButtonBlock extends Placed {
  /** Always `"icon-button"`: which kind this is. */
  type: 'icon-button'
  /** An icon from Songstress's icon set. */
  icon: IconName
  /** What it does, for people who do not see the icon; also its tooltip. */
  label: string
  /** What choosing it does. */
  action: Action
  /** How much it asks to be seen. Left out, "quiet". */
  emphasis?: Emphasis
  /** Shown, but it cannot be chosen. */
  disabled?: boolean
  /** Work it started is going on. */
  busy?: boolean
}

/** What every control has. */
interface ControlBase extends Placed {
  /** What it sets, said beside it. */
  label: string
  /** A line of help under it. */
  help?: string
  /** Shown, but it cannot be used. */
  disabled?: boolean
  /** Told the new value when the person changes it. On the server, an
   * `invoke` is run with the value in its input, as `input.value`. */
  onChange?: Action
}

/** On or off, as a switch. */
export interface SwitchBlock extends ControlBase {
  /** Always `"switch"`: which kind this is. */
  type: 'switch'
  /** Whether it is on. */
  value: boolean
}

/** On or off, as a checkbox. */
export interface CheckboxBlock extends ControlBase {
  /** Always `"checkbox"`: which kind this is. */
  type: 'checkbox'
  /** Whether it is ticked. */
  value: boolean
}

/** A number in a range. */
export interface SliderBlock extends ControlBase {
  /** Always `"slider"`: which kind this is. */
  type: 'slider'
  /** Where it stands, held between `minimum` and `maximum`. */
  value: number
  /** Its lowest value. Each of a slider's numbers is one a 32-bit float
   * carries, as the phones hold it: a slider with a number past that, or
   * with bounds a float makes one, is left out. */
  minimum: number
  /** Its highest value, above `minimum`. */
  maximum: number
  /** How far one move goes, above 0 and no longer than the range (else it
   * is left out, as is a step a float makes nothing). Left out, the app
   * picks one: a hundredth of the range rounded down to a power of ten,
   * never more than 1. Any count of steps is kept: an app draws a tick for
   * each only when there are few. */
  step?: number
}

/** One of a list, in a menu. */
export interface SelectBlock extends ControlBase {
  /** Always `"select"`: which kind this is. */
  type: 'select'
  /** The choices, at most 100. */
  options: { value: string; title: string }[]
  /** The `value` of the option chosen. Left out, nothing is chosen. */
  value?: string
  /** What it says while nothing is chosen. Left out, "Choose one". */
  placeholder?: string
}

/** One of a few, side by side. */
export interface SegmentedBlock extends Omit<ControlBase, 'help'> {
  /** Always `"segmented"`: which kind this is. */
  type: 'segmented'
  /** The choices, two to five; one whose `value` or `title` repeats an
   * earlier one's is left out. A title is at most 40 characters. */
  options: { value: string; title: string }[]
  /** The `value` of the option chosen. */
  value: string
}

/** A line of text, or several. There is no password field: a secret is a
 * setting. */
export interface TextFieldBlock extends ControlBase {
  /** Always `"text-field"`: which kind this is. */
  type: 'text-field'
  /** What it holds. */
  value: string
  /** The hint while it is empty. */
  placeholder?: string
  /** Several lines. */
  multiline?: boolean
  /** The most characters it takes, from 1 to 2,000. */
  maxLength?: number
  /** Told what it holds when the person presses Return in a single line. */
  onSubmit?: Action
}

/** The app's search field. */
export interface SearchFieldBlock extends Placed {
  /** Always `"search-field"`: which kind this is. */
  type: 'search-field'
  /** What it holds. */
  value: string
  /** What it searches, said to screen readers. Left out, "Search". */
  label?: string
  /** The hint while it is empty. Left out, "Search". */
  placeholder?: string
  /** Told what it holds as the person types. */
  onChange?: Action
  /** Told what it holds when the person submits it. */
  onSubmit?: Action
}

/** A day. */
export interface DatePickerBlock extends ControlBase {
  /** Always `"date-picker"`: which kind this is. */
  type: 'date-picker'
  /** The day chosen, as YYYY-MM-DD. Left out, none. A day that is no real
   * day of the calendar (`2026-02-30`, `9999-99-99`) is left out, here and
   * in `minimum` and `maximum`. */
  value?: string
  /** The earliest day it takes, as YYYY-MM-DD. */
  minimum?: string
  /** The latest day it takes, as YYYY-MM-DD. */
  maximum?: string
}

/** Rows, as a block. */
export interface ListBlock extends Placed {
  /** Always `"list"`: which kind this is. */
  type: 'list'
  /** A heading over the rows. */
  title?: string
  /** The rows, at most 200. */
  items: (Row | SongRow)[]
  /** What it shows when it holds no rows. Left out, "Nothing here yet". */
  empty?: EmptyState
}

/** One cell of a table: words, a badge, a progress, or an instant the app
 * writes in the person's own language and time zone. An instant is RFC 3339
 * with its zone, as `Date.prototype.toISOString` writes one (seconds and
 * thousandths may be left out: `2026-11-26T22:05+08:00`), on a real day, the
 * hour 00 to 23; every reader holds it to that one rule, so a cell that is
 * not (`2026-02-30T10:00Z`, `T24:00`, a fraction of other than three digits)
 * is an empty text on every engine. */
export type TableCell =
  | { type: 'text'; text: string; tone?: Tone }
  | { type: 'badge'; text: string; tone?: Tone }
  | { type: 'progress'; value: number }
  | { type: 'time'; at: string }

/** Rows of cells under column headings. On a phone each row is drawn as a
 * settings row: the first column's cell its label, the last its value. */
export interface TableBlock extends Placed {
  /** Always `"table"`: which kind this is. */
  type: 'table'
  /** The columns, one to eight. */
  columns: { id: string; title: string; align?: 'start' | 'end' }[]
  /** The rows, at most 200; a row holds one cell a column. */
  rows: { id: string; cells: TableCell[]; action?: Action }[]
  /** What it shows when it holds no rows. Left out, "Nothing here yet". */
  empty?: EmptyState
}

/** Nodes that hold nodes, as a block. */
export interface TreeBlock extends Placed {
  /** Always `"tree"`: which kind this is. */
  type: 'tree'
  /** Its top nodes, at most 200 a level. */
  nodes: (TreeNode | SongRow)[]
  /** Told `{ id, open }` when the person opens or closes a node. The app
   * keeps what the person chose: a node's `open` is how it stands at first,
   * and a later tree's `open` does not take the choice back. */
  onExpand?: Action
}

/** The app's own Play button, for something in the library. */
export interface PlayButtonBlock extends Placed {
  /** Always `"play-button"`: which kind this is. */
  type: 'play-button'
  /** What it plays. */
  what: Playable
  /** Its label. Left out, "Play". */
  title?: string
}

/** What a detail screen, a section and a panel are built from. */
export type Block =
  | StackBlock
  | SectionBlock
  | TextBlock
  | IconBlock
  | ImageBlock
  | BadgeBlock
  | ProgressBlock
  | BannerBlock
  | DividerBlock
  | SpacerBlock
  | CollapsibleBlock
  | ButtonBlock
  | MenuBlock
  | ShelfBlock
  | SongRow
  | AlbumCard
  | ArtistCard
  | PlaylistCard
  | GridBlock
  | BoxBlock
  | TabsBlock
  | ProseTextBlock
  | SpriteBlock
  | CoverBlock
  | EmptyBlock
  | SkeletonBlock
  | IconButtonBlock
  | SwitchBlock
  | CheckboxBlock
  | SliderBlock
  | SelectBlock
  | SegmentedBlock
  | TextFieldBlock
  | SearchFieldBlock
  | DatePickerBlock
  | ListBlock
  | TableBlock
  | TreeBlock
  | PlayButtonBlock
  | Card

// ── form fields ──────────────────────────────────────────────────────────────
// A field's `name` is the key its value is handed over under. The app keeps
// what is typed until the form is submitted. There is no password field: a
// secret is asked for on the extension's settings page, never in a page.

interface FieldBase {
  /** Unique in the form. */
  name: string
  /** The field's label. */
  label: string
  /** A line of help under the field. */
  help?: string
}

/** A form's text field. */
export interface TextField extends FieldBase {
  /** Always `"text-field"`: which kind this is. */
  type: 'text-field'
  /** What it holds at first. */
  value?: string
  /** The hint while it is empty. */
  placeholder?: string
  /** Several lines. */
  multiline?: boolean
  /** The most characters it takes. */
  maxLength?: number
  /** It may not be sent empty. */
  required?: boolean
}

/** A form's switch: on or off. */
export interface SwitchField extends FieldBase {
  /** Always `"switch"`: which kind this is. */
  type: 'switch'
  /** Whether it is on at first. */
  value?: boolean
}

/** A form's checkbox: true or false. */
export interface CheckboxField extends FieldBase {
  /** Always `"checkbox"`: which kind this is. */
  type: 'checkbox'
  /** Whether it is ticked at first. */
  value?: boolean
}

/** A form's slider over a range of numbers. */
export interface SliderField extends FieldBase {
  /** Always `"slider"`: which kind this is. */
  type: 'slider'
  /** Where it stands at first. */
  value?: number
  /** Its lowest value. Each of a slider's numbers is one a 32-bit float
   * carries, as the phones hold it: bounds past that, or bounds a float
   * makes one, leave the field out. */
  minimum: number
  /** Its highest value. */
  maximum: number
  /** How far one move goes, above 0 and no longer than the range (else it
   * is left out, as is a step a float makes nothing). Left out, the app
   * picks one, as for a slider block. Any count of steps is kept. */
  step?: number
}

/** A form's choice of one option from a list. */
export interface PickerField extends FieldBase {
  /** Always `"picker"`: which kind this is. */
  type: 'picker'
  /** The `value` of the option chosen. */
  value?: string
  /** The choices. */
  options: { value: string; title: string }[]
}

/** A form's date picker. */
export interface DateField extends FieldBase {
  /** Always `"date-picker"`: which kind this is. */
  type: 'date-picker'
  /** A day, as YYYY-MM-DD: one that is no real day of the calendar is left
   * out, here and in `minimum` and `maximum`. */
  value?: string
  /** The earliest date it takes. */
  minimum?: string
  /** The latest date it takes. */
  maximum?: string
}

/** One field of a form: what a `form` screen's sections hold. */
export type Field = TextField | SwitchField | CheckboxField | SliderField | PickerField | DateField

/** What a form's fields hold when it is submitted, by field name. */
export type FormValues = Record<string, string | number | boolean>

// ── screens: what a whole page is ────────────────────────────────────────────

/** What a list or a grid shows when it has nothing to show. */
export interface EmptyState {
  /** What it says when there is nothing. */
  title: string
  /** A sentence more. */
  text?: string
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** A button that does something about it. */
  button?: { title: string; action: Action }
}

/** A page of rows. */
export interface ListScreen {
  /** Always `"list"`: which kind this is. */
  type: 'list'
  /** Its sections of rows. */
  sections: { title?: string; items: (Row | SongRow)[] }[]
  /** A search field over the list. The page is rendered again as the person
   * types, with what they typed in `RenderContext.search`. */
  search?: { placeholder?: string }
  /** What it shows when it holds nothing. */
  empty?: EmptyState
  /** There are more rows: when the end is reached the page is rendered again
   * with this in `RenderContext.cursor`, and its rows are added below. */
  nextCursor?: string
}

/** A page of cards. */
export interface GridScreen {
  /** Always `"grid"`: which kind this is. */
  type: 'grid'
  /** Its sections of cards. */
  sections: { title?: string; items: (Card | AlbumCard | ArtistCard | PlaylistCard)[] }[]
  /** A search field over it, with its hint. */
  search?: { placeholder?: string }
  /** What it shows when it holds nothing. */
  empty?: EmptyState
  /** There are more cards: when the end is reached the page is rendered again
   * with this in `RenderContext.cursor`, and its cards are added below. */
  nextCursor?: string
}

/** A page of blocks, read from top to bottom. */
export interface DetailScreen {
  /** Always `"detail"`: which kind this is. */
  type: 'detail'
  /** Its blocks, read from top to bottom. */
  children: Block[]
}

/** A page of fields and one button that submits them. */
export interface FormScreen {
  /** Always `"form"`: which kind this is. */
  type: 'form'
  /** Its sections of fields. */
  sections: { title?: string; footer?: string; fields: Field[] }[]
  /** The button that hands the values to a command. */
  submit: {
    title: string
    /** The command that receives the form. Its handler is given `input` as
     * it is here, and the fields in `CommandContext.values`. */
    command: string
    /** JSON. */
    input?: unknown
  }
}

/** A node of a tree: a row that may hold rows of its own. */
export interface TreeNode {
  /** Always `"node"`: which kind this is. */
  type: 'node'
  /** Unique in the tree. A node with none is drawn by no app, and the SDK's log says which (API 0.1.17). */
  id: string
  /** Its title. */
  title: string
  /** A line under the title. */
  subtitle?: string
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** A picture beside it. */
  image?: ImageSource
  /** A badge beside it. */
  badge?: BadgeBlock
  /** What choosing it does. */
  action?: Action
  /** Its menu. */
  menu?: MenuEntry[]
  /** The nodes under it, given now. An empty list is none given. */
  children?: (TreeNode | SongRow)[]
  /** It has nodes under it that are not given now: when the person opens
   * it, the page is rendered again with its id in `RenderContext.node`, and
   * the answer's `nodes` are drawn under it. Left out when `children` holds
   * a node; kept when `children` is an empty list (API 0.1.17: an older app
   * reads such a node as one with nothing under it). */
  expandable?: boolean
  /** Open at first, on the web and the desktop; then the app keeps what
   * the person opens and closes. A phone opens a node with nodes under it as
   * a page of its own. */
  open?: boolean
  /** Names the node among its siblings. At most 64 characters. */
  key?: string
  /** What stands at its start, in place of its picture, as a row's. */
  leading?: Row['leading']
  /** What stands at its end, before its menu, as a row's. */
  trailing?: Row['trailing']
  /** Shown, but it cannot be chosen. */
  disabled?: boolean
}

/** A page of nodes in a tree: folders, groups, anything that holds more of
 * itself. The web and desktop apps open a node in place; the phones open it
 * as a page of its own, titled with the node's title. */
export interface TreeScreen {
  /** Always `"tree"`: which kind this is. */
  type: 'tree'
  /** The tree's top nodes, or the nodes under `RenderContext.node`. */
  nodes: (TreeNode | SongRow)[]
  /** A search field over it, with its hint. */
  search?: { placeholder?: string }
  /** What it shows when it holds nothing. */
  empty?: EmptyState
}

/** What a page is: a list, a grid, a tree, a detail or a form, by its `type`. */
export type Screen = ListScreen | GridScreen | DetailScreen | FormScreen | TreeScreen

/** What a panel shows inside one of Songstress's own screens. */
export interface PanelContent {
  /** Its blocks. */
  children: Block[]
}

/** What a status item shows in the player: an icon and a few words, the
 * extension's own state at a glance. */
export interface StatusContent {
  /** A few words; left out, the icon alone, named by the status item's
   * declared title for people who do not see it. */
  text?: string
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** A sprite of the package's own, drawn in the icon's place at the icon's
   * size (its `size` is not read). An app older than API 0.1.13 draws `icon`. */
  sprite?: SpriteBlock
  /** Its colour, by meaning; the theme decides the colour itself. */
  tone?: Tone
  /** A line more, shown on hover or a long press. */
  tooltip?: string
  /** From 0 to 1: how far some work of the extension's is. */
  progress?: number
  /** Work is going on, with no telling how far it is. */
  busy?: boolean
  /** What choosing it does. */
  action?: Action
}

// ── actions: what a tap does ─────────────────────────────────────────────────

/** Something to play: songs by id, or everything of an album, an artist or a
 * playlist. */
export type Playable = { songIds: string[] } | { albumId: string } | { artistId: string } | { playlistId: string }

/** The extension's own place in one of Songstress's pages (API 0.1.17):
 * `settings`, the member's page of it in Settings, Extensions (their settings,
 * this device's, their sign-in); `privacy` (API 0.1.18), Settings, Privacy at
 * what it asks of them, where they say yes or take it back; `manage`, the
 * admin's page of it in Manage, Extensions (its grants, the server's settings,
 * its log). */
export type OwnPage = 'settings' | 'privacy' | 'manage'

/** Where a tap can lead: a page or a view of the extension's own, Songstress's
 * page for something in the library, Songstress's page for something one of the
 * extension's own sources finds, or the extension's own place in Songstress's
 * pages (`{ extension: 'settings' }`, `{ extension: 'privacy' }`,
 * `{ extension: 'manage' }`, API 0.1.17, `privacy` from 0.1.18): each app
 * opens it its own way (the web's sidebar, a phone's Settings tab). It opens
 * the page and answers nothing for the person. Manage opens for an admin; for
 * a member it opens nothing.
 *
 * `{ catalog: 'album', source: 'tunes', id }` (API 0.1.18) is the page Search
 * opens for a result: an album or a playlist with its songs and Add to
 * Library, or an artist to follow, with their releases. `source` is
 * the id of one of the extension's own `contributes.providers.lookup` whose
 * `types` hold that kind, and `id` what its lookup is handed. A tap that names
 * any other source is left out.
 *
 * An older app does nothing on the tap, as with any action it cannot read. */
export type Destination =
  | { page: string; params?: Record<string, string> }
  | { view: string; params?: Record<string, string> }
  | { library: LibraryType; id: string }
  | { catalog: 'album' | 'artist' | 'playlist'; source: string; id: string }
  | { extension: OwnPage }

/** Runs one of the extension's commands, handing it `input` (JSON). */
export interface InvokeAction {
  /** Always `"invoke"`: which kind this is. */
  type: 'invoke'
  /** The command to run. */
  command: string
  /** JSON handed to the command as its input. */
  input?: unknown
}

/** Opens one of the extension's pages or views, Songstress's own page for something in the library or for something
 * one of the extension's sources finds, or the extension's own place in Settings, in Privacy or in Manage: as a page,
 * or as a sheet (a sheet is for the extension's pages). */
export interface NavigateAction {
  /** Always `"navigate"`: which kind this is. */
  type: 'navigate'
  /** Where it goes. */
  to: Destination
  /** Left out, "page": pushed like any page. A sheet slides over the screen.
   * On the phones a sheet has no navigation bar, so a list or a grid that
   * asks for `search` shows no search field there: present it as a page. */
  present?: 'page' | 'sheet'
}

/** Plays now, as a tap on a song does. */
export interface PlayAction {
  /** Always `"play"`: which kind this is. */
  type: 'play'
  /** The library songs to play. */
  what: Playable
}

/** Adds to the queue: at its end, or right after the current song. What is
 * playing is never touched. */
export interface QueueAction {
  /** Always `"queue"`: which kind this is. */
  type: 'queue'
  /** The library songs to add. */
  what: Playable
  /** Right after the current song, not at the end. */
  next?: boolean
}

/** Opens an http or https address in the browser. */
export interface OpenUrlAction {
  /** Always `"openUrl"`: which kind this is. */
  type: 'openUrl'
  /** The address to open, http or https. */
  url: string
}

/** Copies text to the clipboard. */
export interface CopyAction {
  /** Always `"copy"`: which kind this is. */
  type: 'copy'
  /** The text to copy. */
  text: string
}

/** Opens the device's share sheet. */
export interface ShareAction {
  /** Always `"share"`: which kind this is. */
  type: 'share'
  /** The title shared. */
  title?: string
  /** The text shared. */
  text?: string
  /** The address shared. */
  url?: string
}

/** Shows a short message that goes away by itself. */
export interface ToastAction {
  /** Always `"toast"`: which kind this is. */
  type: 'toast'
  /** The message. */
  message: string
  /** Its colour, by meaning. */
  tone?: 'default' | 'success' | 'warning' | 'danger'
}

/** Asks first, then does `action` when the person agrees. */
export interface ConfirmAction {
  /** Always `"confirm"`: which kind this is. */
  type: 'confirm'
  /** What is asked. */
  title: string
  /** A sentence more. */
  message?: string
  /** The word on the button that agrees. */
  confirm?: string
  /** Yes is drawn as a destructive choice. */
  destructive?: boolean
  /** What happens on yes. */
  action: Action
}

/** Renders the page, panel or status item it came from again. */
export interface RefreshAction {
  /** Always `"refresh"`: which kind this is. */
  type: 'refresh'
}

/** One choice of a pick. */
export interface PickItem {
  /** What the command is handed when this is chosen. Unique in the pick. */
  id: string
  /** Its title. */
  title: string
  /** A line under the title. */
  subtitle?: string
  /** An icon from Songstress's icon set. */
  icon?: IconName
  /** A picture beside it. */
  image?: ImageSource
  /** Chosen at first, in a pick of several. */
  picked?: boolean
}

/** Asks the person to choose, with Songstress's own picker (a search field
 * over a long list), then runs a command with what they chose. Nothing runs
 * when they choose nothing and close it. */
export interface PickAction {
  /** Always `"pick"`: which kind this is. */
  type: 'pick'
  /** What the picker asks, as its heading. */
  title: string
  /** The hint in the search field. */
  placeholder?: string
  /** What to choose from, up to 100. */
  items: PickItem[]
  /** Several may be chosen. Left out, one. */
  many?: boolean
  /** The command that is handed the choice: `CommandContext.answer` is the
   * id chosen, or the ids for a pick of several. */
  command: string
  /** JSON, handed to the command as its input. */
  input?: unknown
}

/** Asks the person for a line of text, then runs a command with it. Never a
 * password: a secret is a setting. Nothing runs when they close it. */
export interface InputAction {
  /** Always `"input"`: which kind this is. */
  type: 'input'
  /** What is asked, as a heading. */
  title: string
  /** A line under the title: what to write. */
  prompt?: string
  /** The hint while the field is empty. */
  placeholder?: string
  /** What the field holds at first. */
  value?: string
  /** Several lines. */
  multiline?: boolean
  /** The most characters it takes. */
  maxLength?: number
  /** It cannot be sent empty. */
  required?: boolean
  /** The word on the button that sends it. Left out, "Done". */
  submit?: string
  /** The command that is handed the text, as `CommandContext.answer`. */
  command: string
  /** JSON, handed to the command as its input. */
  input?: unknown
}

/** What an `upload` takes: images (PNG, JPEG, WebP), JSON, or text. */
export type UploadKind = 'image' | 'json' | 'text'

/** Asks the person for a file from their device and keeps it in the
 * extension's files (their part), then runs a command: the app itself reads
 * and sends the file, and the extension's code never holds its bytes. The
 * file is kept as `folder` and its own name, cleaned (a file of that name is
 * replaced); one that is not what its name says is refused. Nothing runs when
 * the person closes the picker. It counts as one question. Needs the
 * permission `storage`. */
export interface UploadAction {
  /** Always `"upload"`: which kind this is. */
  type: 'upload'
  /** What the picker is for, where the app shows a title. */
  title?: string
  /** What it takes; at least one. */
  accept: UploadKind[]
  /** The folder the files are kept in: up to three of a-z, 0-9, `.`, `_` and `-`, joined by `/`. */
  folder?: string
  /** Up to four files at once. */
  many?: boolean
  /** The command run once they are kept: `CommandContext.answer` holds their
   * names, `CommandContext.files` what was kept. */
  command: string
  /** JSON, handed to the command as its input. */
  input?: unknown
}

/** A notice: what an extension has to tell, with up to two things to do
 * about it. It stays until the person closes it or picks one. */
export interface Notice {
  /** What the notice is about, in a few words. */
  title: string
  /** A sentence or two more. */
  message?: string
  /** Left out, "info". */
  tone?: 'info' | 'success' | 'warning' | 'danger'
  /** Each a title and what it does; at most two. */
  buttons?: { title: string; action: Action }[]
}

/** Shows a notice (`toast` is the message that goes away by itself). */
export interface NotifyAction extends Notice {
  /** Always `"notify"`: which kind this is. */
  type: 'notify'
}

/** What a tap, a button or a command's answer does: one of the actions, by its `type`. */
export type Action =
  | InvokeAction
  | NavigateAction
  | PlayAction
  | QueueAction
  | OpenUrlAction
  | CopyAction
  | ShareAction
  | ToastAction
  | ConfirmAction
  | RefreshAction
  | PickAction
  | InputAction
  | NotifyAction
  | UploadAction

// ── rendering ────────────────────────────────────────────────────────────────

/** What a page's renderer is told. */
export interface RenderContext {
  /** The member looking at the page. */
  userId: string
  /** The app that will draw the tree. */
  client: ClientInfo
  /** What the page was opened with (`Destination.params`). */
  params: Record<string, string>
  /** What the person typed in the page's search field. */
  search?: string
  /** The `nextCursor` of the rows already shown, when more are asked for. */
  cursor?: string
  /** On a tree, the id of the node the person opened: answer the nodes
   * under it. */
  node?: string
}

/** What a panel's renderer is told: who looks, and what the screen shows.
 * The artist or album of the page is handed over whole to an extension
 * granted `library.read`, and left out for any other; the song playing, on a
 * "now-playing" panel, is what the member plays (`song`). */
export interface PanelContext {
  /** The member looking at the panel. */
  userId: string
  /** The app it is drawn in. */
  client: ClientInfo
  /** The song playing, on a "now-playing" panel: what the member plays, so
   * there only when the extension holds `listening.read` and this member
   * said yes to it, and never while they listen privately. With
   * `library.read` alone the panel still draws, with no song (API 0.1.14;
   * before it, `library.read` was enough). */
  song?: Song
  /** The artist of the page, on an "artist" panel, to an extension granted
   * `library.read`. */
  artist?: Artist
  /** The album of the page, on an "album" panel, to an extension granted
   * `library.read`. */
  album?: Album
  /** The playlist of the page, on a "playlist" panel: whole to an extension
   * granted `library.read` when it is public or, with the viewing member's
   * yes to the extension's `listening.playlists`, when it is their own or
   * one of the server's shared ones; its id alone otherwise (a server before
   * API 0.1.18 leaves it out without `library.read`). */
  playlist?: Playlist | Pick<Playlist, 'id'>
}

/** What a status item's renderer is told: who looks, and the song playing
 * when the member lets the extension know what they play (`song`). */
export interface StatusContext {
  /** The member whose player shows the item. */
  userId: string
  /** The app it is drawn in. */
  client: ClientInfo
  /** The song playing: what the member plays, so there only when the
   * extension holds `listening.read` and this member said yes to it, and
   * never while they listen privately. With `library.read` alone the surface
   * still draws, with no song (API 0.1.14; before it, `library.read` was
   * enough). */
  song?: Song
}

/** Builds a page's screen, written by hand or with songstress/ui's
 * components. Registered with `songstress.ui.pages.register`. */
export type PageRenderer = (context: RenderContext) => Awaitable<Screen | UiElement>

/** Builds a panel; null when it has nothing to show here: it is then left out. */
export type PanelRenderer = (context: PanelContext) => Awaitable<PanelContent | UiElement | null>

/** Says what a status item shows; null when it has nothing to say now: it is
 * then left out. */
export type StatusRenderer = (context: StatusContext) => Awaitable<StatusContent | UiElement | null>

/** Renderers for the manifest's `contributes.pages`, each registered in the
 * entry its page names in `render`. */
export interface Pages {
  /** Registers the renderer of a declared page.
   * @param id - The id the manifest declares it under.
   * @param render - Builds the page each time it is shown.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.ui.pages.register('recent', async (context) => {
   *   const ids = (await songstress.storage.get<string[]>('recent', { userId: context.userId })) ?? []
   *   return {
   *     type: 'list',
   *     sections: [{ title: 'Played lately', items: ids.map((songId) => ({ type: 'song' as const, songId })) }],
   *     empty: { title: 'Nothing played yet' },
   *   }
   * })
   * ```
   */
  register(id: string, render: PageRenderer): Disposable
}

/** Renderers for the manifest's `contributes.panels`. */
export interface Panels {
  /** Registers the renderer of a declared panel.
   * @param id - The id the manifest declares it under.
   * @param render - Builds the panel each time it is shown.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.ui.panels.register('song-facts', (context) => {
   *   if (!context.song) return null
   *   const { title, genre, year } = context.song
   *   return { children: [{ type: 'text', text: `${title}: ${genre ?? 'no genre'}, ${year ?? 'year unknown'}` }] }
   * })
   * ```
   */
  register(id: string, render: PanelRenderer): Disposable
}

/** Renderers for the manifest's `contributes.status`. A status item is
 * rendered when the player shows it, when the song changes, and when it is
 * refreshed. */
export interface StatusItems {
  /** Registers the renderer of a declared status item.
   * @param id - The id the manifest declares it under.
   * @param render - Says what the item shows each time it is rendered.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.ui.status.register('sync', async (context) => {
   *   const at = await songstress.storage.get<string>('synced-at', { userId: context.userId })
   *   return at ? { text: 'Synced', tooltip: `Last synced ${at}` } : { text: 'Not synced', tone: 'warning' }
   * })
   * ```
   */
  register(id: string, render: StatusRenderer): Disposable
}

/** What to render again: one of the extension's pages, panels, status
 * items or overlays, by its id. */
export type RefreshTarget = { page: string } | { panel: string } | { status: string } | { overlay: string }

/** What an overlay's renderer is told: who looks, the app, the song playing
 * when the member lets the extension know what they play (`song`), and the
 * overlay's box. */
export interface OverlayContext {
  /** The member whose app shows it. */
  userId: string
  /** The app it is drawn in. */
  client: ClientInfo
  /** The song playing: what the member plays, so there only when the
   * extension holds `listening.read` and this member said yes to it, and
   * never while they listen privately. With `library.read` alone the surface
   * still draws, with no song (API 0.1.14; before it, `library.read` was
   * enough). */
  song?: Song
  /** Its box, in points: the manifest's `size`, as the app holds it. */
  size: { width: number; height: number }
}

/** Builds an overlay's components; null when it has nothing to show now. */
export type OverlayRenderer = (context: OverlayContext) => Awaitable<PanelContent | UiElement | null>

/** Renderers for the manifest's `contributes.overlays` that name `render`.
 * The web and the desktop draw overlays; a phone draws none and calls no
 * renderer of one. */
export interface Overlays {
  /** Registers the renderer of a declared overlay.
   * @param id - The id the manifest declares it under.
   * @param render - Builds what the overlay shows while it is drawn.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.ui.overlays.register('pet', (context) => ({
   *   children: [{ type: 'text', text: context.song ? `Listening to ${context.song.title}` : 'Resting' }],
   * }))
   * ```
   */
  register(id: string, render: OverlayRenderer): Disposable
}

/** A sidebar entry's badge: a count from 1 to 9999, a dot, or none (null or
 * 0). An app shows a count over 99 as "99+". */
export type SidebarBadge = number | 'dot' | null

/** A context key's value, of the type `contributes.context` declares (a text
 * at most 100 characters); null puts back its default. */
export type ContextValue = boolean | number | string | null

/** Declared interface. Both sides; no permission. */
export interface Ui {
  /** The renderers of the extension's pages. */
  pages: Pages
  /** The renderers of the extension's panels. */
  panels: Panels
  /** The renderers of the extension's status items. */
  status: StatusItems
  /** The renderers of the extension's overlays. */
  overlays: Overlays
}

/**
 * Whom the server entry sets a surface's state for: one member (`{ userId }`),
 * or every member who sees the install, said in words (`{ everyone: true }`).
 * It is never left out, so a call that forgets its member never shows one
 * member's count to everyone: a call with neither answers `invalid`.
 * @example
 * ```ts
 * import { songstress } from 'songstress/server'
 *
 * await songstress.ui.sidebar.setBadge('inbox', 'dot', { everyone: true })
 * ```
 */
export type SurfaceAudience = ForUser | { everyone: true }

/** Status items as the server entry has them: rendered, or set from code. */
export interface ServerStatusItems extends StatusItems {
  /** Sets what a status item shows for one member, or for every member, until
   * it is set again: kept by the server and pushed
   * to the member's open apps, which show it in place of the renderer's
   * answer (null hands the item back to its renderer). A member's own value
   * stands over the one for every member.
   * @param id - The status item's id.
   * @param value - What it shows, read as a renderer's answer is; null for the renderer's.
   * @param who - The member (`{ userId }`), or every member (`{ everyone: true }`).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.jobs.register('sync', async (run) => {
   *   await songstress.ui.status.set('sync', { text: 'Syncing', busy: true }, { everyone: true })
   *   if (run.userId) await songstress.ui.status.set('sync', { text: 'Synced', tone: 'success' }, { userId: run.userId })
   * })
   * ```
   */
  set(id: string, value: StatusContent | null, who: SurfaceAudience): Promise<void>
}

/** Status items as client code has them: rendered, or set from code. */
export interface ClientStatusItems extends StatusItems {
  /** Sets what a status item shows in this app, in place of the renderer's
   * answer (null hands it back), until it is set again or this extension's
   * code stops running here: kept on this device, in memory, never sent to
   * the server. It stands over what the server entry set.
   * @param id - The status item's id.
   * @param value - What it shows, read as a renderer's answer is; null for the renderer's.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.ui.status.set('timer', { text: '12 min left', icon: 'clock' })
   * ```
   */
  set(id: string, value: StatusContent | null): Promise<void>
}

/** Overlays as the server entry has them: registered, shown and hidden. */
export interface ServerOverlays extends Overlays {
  /** Shows a declared overlay again for one member, or every member, where
   * its `when` holds: kept by the server. Never over a person's own hide,
   * which only that person undoes.
   * @param id - The overlay's id.
   * @param who - The member (`{ userId }`), or every member (`{ everyone: true }`).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (_song, play) => {
   *   await songstress.ui.overlays.show('pet', { userId: play.userId })
   * })
   * ```
   */
  show(id: string, who: SurfaceAudience): Promise<void>
  /** Hides a declared overlay for one member, or every member, until code
   * shows it again: kept by the server.
   * @param id - The overlay's id.
   * @param who - The member (`{ userId }`), or every member (`{ everyone: true }`).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * await songstress.ui.overlays.hide('pet', { everyone: true })
   * ```
   */
  hide(id: string, who: SurfaceAudience): Promise<void>
}

/** Overlays as client code has them: registered, shown and hidden here. On a
 * phone, which draws none, a call shows nothing and does not fail for it (an
 * id the manifest does not declare, or too many writes, is refused there as
 * anywhere): `ClientCapabilities.overlays` says whether this app draws them. */
export interface ClientOverlays extends Overlays {
  /** Shows a declared overlay in this app, where its `when` holds, until code
   * hides it or this extension's code stops running here. Never over a
   * person's own hide.
   * @param id - The overlay's id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.ui.overlays.show('pet')
   * ```
   */
  show(id: string): Promise<void>
  /** Hides a declared overlay in this app until code shows it again.
   * @param id - The overlay's id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.ui.overlays.hide('pet')
   * ```
   */
  hide(id: string): Promise<void>
}

/** The extension's sidebar entries, as the server entry has them. */
export interface ServerSidebar {
  /** Sets the badge of one of `contributes.sidebar`'s entries for one member,
   * or every member: kept by the server and pushed to the member's open apps. A member's own badge stands over the one for
   * every member.
   * @param id - The entry's id.
   * @param badge - A count from 1 to 9999, "dot", or null (or 0) for none.
   * @param who - The member (`{ userId }`), or every member (`{ everyone: true }`).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.jobs.register('inbox', async (run) => {
   *   const unread = (await songstress.storage.get<string[]>('unread', { userId: run.userId ?? '' })) ?? []
   *   if (run.userId) await songstress.ui.sidebar.setBadge('inbox', unread.length, { userId: run.userId })
   * })
   * ```
   */
  setBadge(id: string, badge: SidebarBadge, who: SurfaceAudience): Promise<void>
}

/** The extension's sidebar entries, as client code has them. */
export interface ClientSidebar {
  /** Sets the badge of one of `contributes.sidebar`'s entries in this app,
   * until it is set again or this extension's code stops running here: kept
   * on this device, in memory. It stands over the server entry's.
   * @param id - The entry's id.
   * @param badge - A count from 1 to 9999, "dot", or null (or 0) for none.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.ui.sidebar.setBadge('inbox', 'dot')
   * ```
   */
  setBadge(id: string, badge: SidebarBadge): Promise<void>
}

/** The extension's context keys (`contributes.context`), which its `when`
 * conditions read as `ctx.<key>`, as the server entry has them. */
export interface ServerContextKeys {
  /** Sets a context key for one member, or every member: kept by the server
   * and pushed to the member's open apps, whose conditions read it at once. A
   * member's own value stands over the one for every member.
   * @param key - The key, as `contributes.context` declares it.
   * @param value - Of the key's type; null for its default.
   * @param who - The member (`{ userId }`), or every member (`{ everyone: true }`).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (_song, play) => {
   *   await songstress.ui.context.set('mood', 'dancing', { userId: play.userId })
   * })
   * ```
   */
  set(key: string, value: ContextValue, who: SurfaceAudience): Promise<void>
}

/** The extension's context keys, as client code has them. */
export interface ClientContextKeys {
  /** Sets a context key in this app, until it is set again or this
   * extension's code stops running here: kept on this device, in memory. It
   * stands over the server entry's.
   * @param key - The key, as `contributes.context` declares it.
   * @param value - Of the key's type; null for its default.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.ui.context.set('asleep', true)
   * ```
   */
  set(key: string, value: ContextValue): Promise<void>
}

/** The extension's in-app views (`views[].inApp`), as client code has them. */
export interface ClientViews {
  /** Hands a message (JSON, 16 KiB at most, thirty a second for a view) to
   * one of the extension's views open in this app, whose code hears it with
   * `on('message', …)` of `songstress/view`. Resolves whether one heard it.
   * @param view - The view's id.
   * @param message - JSON for the view's code.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onTrackChange(async (song) => {
   *   await songstress.ui.views.post('scope', { title: song?.title ?? null })
   * })
   * ```
   */
  post(view: string, message: unknown): Promise<boolean>
}

/** Declared interface as the server entry has it: it may also tell a member
 * something, or have their apps render something again, while they are
 * open. Nothing is kept for an app that is closed. */
export interface ServerUi extends Ui {
  /** The status items, rendered or set from code. */
  status: ServerStatusItems
  /** The overlays, registered, shown and hidden. */
  overlays: ServerOverlays
  /** The sidebar entries' badges. */
  sidebar: ServerSidebar
  /** The context keys. */
  context: ServerContextKeys
  /** Shows a notice in the member's open apps. At most ten an hour for one
   * member: more reject with "limit-exceeded".
   * @param notice - The notice.
   * @param user - The member whose apps show it.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onScrobble(async (song, play) => {
   *   await songstress.ui.notify({ title: 'Scrobbled', message: `${song.artist} - ${song.title}`, tone: 'success' }, { userId: play.userId })
   * })
   * ```
   */
  notify(notice: Notice, user: ForUser): Promise<void>
  /** Has the member's open apps render a page, a panel, a status item or an
   * overlay again, where it is showing. For one member and one target it is
   * told at most once a second: asked again sooner, however many
   * times, it is rendered once more when the second ends, so the last
   * ask is never lost.
   * @param target - What to render again.
   * @param user - The member whose apps render it.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (song, play) => {
   *   await songstress.storage.set('recent', [song.id], { userId: play.userId })
   *   await songstress.ui.refresh({ page: 'recent' }, { userId: play.userId })
   * })
   * ```
   */
  refresh(target: RefreshTarget, user: ForUser): Promise<void>
  /** Hands a message (JSON, 64 KiB at most) to the extension's own client
   * code in the member's open apps, which hears it through
   * `hooks.onMessage`: how background work signals the extension's interface
   * that something happened. Nothing is kept: an app that is closed, starting,
   * or not running the client code then never hears it, and nothing replays
   * it, so a message is a signal, never state: keep what a surface shows with
   * `storage.set(key, value, { userId })`, which `useStored` and a
   * `createStoredStore` follow by themselves. 300 a minute for one member at most.
   * @param message - JSON for the client code's listener.
   * @param user - The member whose apps hear it.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.jobs.register('sync', async (run) => {
   *   if (run.userId) await songstress.ui.post({ synced: true, runId: run.runId }, { userId: run.userId })
   * })
   * ```
   */
  post(message: unknown, user: ForUser): Promise<void>
}

/** Declared interface as client code has it: the same, in its own app. */
export interface ClientUi extends Ui {
  /** The status items, rendered or set from code. */
  status: ClientStatusItems
  /** The overlays, registered, shown and hidden here. */
  overlays: ClientOverlays
  /** The sidebar entries' badges, here. */
  sidebar: ClientSidebar
  /** The context keys, here. */
  context: ClientContextKeys
  /** The in-app views open here. */
  views: ClientViews
  /** Shows a notice in this app. At most ten an hour.
   * @param notice - The notice.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.ui.notify({ title: 'Copied', message: 'The link is on your clipboard', tone: 'success' })
   * ```
   */
  notify(notice: Notice): Promise<void>
  /** Renders a page, a panel, a status item or an overlay again, where it is
   * showing, at once: asked again while that render is on its way, it is
   * rendered once more when it answers, however many asks came.
   * @param target - What to render again.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.settings.onChange(async (change) => {
   *   if (change.key === 'style') await songstress.ui.refresh({ panel: 'song-facts' })
   * })
   * ```
   */
  refresh(target: RefreshTarget): Promise<void>
  /** Opens one of the extension's pages or views, Songstress's page for
   * something of the library, or the extension's own place in Settings, in
   * Privacy or in Manage (API 0.1.17, Privacy from 0.1.18), as the
   * `navigate` action does: only when a person pressed something of the
   * extension's in this app in the last five seconds (else `not-available`,
   * and the screen stays), once a second at most. A destination an app cannot read is `invalid`.
   * @param to - Where to go.
   * @param options - As a page (left out) or as a sheet.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.commands.register('open-album', async () => {
   *   const { song } = await songstress.player.getState()
   *   if (song?.albumId) await songstress.ui.navigate({ library: 'album', id: song.albumId })
   * })
   * songstress.commands.register('choose-style', async () => {
   *   // Its own page in Settings, where the member's settings of it are.
   *   await songstress.ui.navigate({ extension: 'settings' })
   * })
   * ```
   */
  navigate(to: Destination, options?: { present?: 'page' | 'sheet' }): Promise<void>
}
