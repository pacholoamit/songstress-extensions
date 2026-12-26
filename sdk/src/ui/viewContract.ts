// The contract of an in-app view (`views[].inApp`, SPEC.md section 10,
// "Views"): its HTML and CSS are drawn inside the app as written, after the
// app keeps only what VIEW_MARKUP allows; its code runs in a worker beside
// them, and changes the document only by patches the frame's own script
// applies, and hears the person only by the events it sends. Every number
// here is held by the side that receives: the app, the frame's script, the
// worker's runtime.

import type { LibraryType } from '../api/index'
import type { CanvasPointer } from './components/types'

/**
 * What an in-app view may be, and do, at most.
 * @example
 * ```ts
 * import { VIEW_CAPS } from 'songstress/ui/reader'
 *
 * // A list a view keeps in its markup stays well under the app's element cap.
 * const rows = Math.min(500, VIEW_CAPS.elements / 4)
 * ```
 */
export const VIEW_CAPS = {
  /** The file `songstress build` makes, in bytes: its pictures and its code are inside it (2 MiB before API 0.1.18). */
  fileBytes: 8 * 1024 * 1024,
  /** Elements of the view's file as a browser parses it: every element of its body (its scripts among them) and
   * each `style` element of its head, as `viewWeight` counts them. */
  elements: 4000,
  /** Characters of style, in those `style` elements and every `style` attribute together. */
  styleChars: 131072,
  /** Views drawn in one app at once. */
  frames: 4,
  /** Changes in one patch. */
  patchOps: 200,
  /** Characters of text in one patch. */
  patchChars: 65536,
  /** Patches a second. */
  patchesPerSecond: 120,
  /** A `text` or `value` change, in characters. */
  textChars: 10000,
  /** A `class` change, in characters. */
  classChars: 1000,
  /** Pictures shown or asked for at once (the `image` change), and how many the app finds a second. */
  pictures: 12,
  picturesPerSecond: 4,
  /** Events a second handed to the worker; moves and resizes are one a frame. */
  eventsPerSecond: 240,
  /** Canvases a view draws on. */
  canvases: 4,
  /** A canvas frame's side, in pixels, and its pixels in all. */
  canvasSide: 1440,
  canvasPixels: 1166400,
  /** Frames asked a second of one canvas, and of a view's canvases together. */
  canvasTicks: 60,
  viewTicks: 120,
  /** Frames a view's worker may post a second. */
  canvasFramesPerSecond: 130,
  /** Canvases a view's worker names or lets go of a second (`drawCanvas`, `dispose`). */
  canvasMessagesPerSecond: 20,
  /** A message client code posts to a view (`ui.views.post`), in bytes, and how many a second. */
  postBytes: 16384,
  postsPerSecond: 30,
  /** A frame later than this, in milliseconds, is slow; a view whose slow
   * frames took more than `slowBudgetMs` of the last `slowWindowMs` is ended. */
  slowFrameMs: 50,
  slowWindowMs: 2000,
  slowBudgetMs: 667,
  /** Times one view opens in a minute, at most: code that hides and shows an overlay cannot cycle it. */
  opensPerMinute: 4,
} as const

/**
 * The markup an app keeps of an in-app view: these elements and attributes
 * (and any `aria-` or `data-` attribute); an `input` of these types; an
 * `img` whose `src` is a `data:` address of these picture types. Everything
 * else is taken out before the view is drawn: every script, link, frame,
 * `on…` attribute, address and `autofocus`. Every field is given
 * `autocomplete="off"`.
 * @example
 * ```ts
 * import { VIEW_MARKUP } from 'songstress/ui/reader'
 *
 * const kept = (tag: string) => (VIEW_MARKUP.elements as readonly string[]).includes(tag)
 * console.log(kept('canvas'), kept('script')) // true false
 * ```
 */
export const VIEW_MARKUP = {
  elements: [
    'div', 'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'section', 'article',
    'header', 'footer', 'main', 'nav', 'aside', 'figure', 'figcaption', 'blockquote', 'pre', 'code', 'em', 'strong', 'b',
    'i', 'u', 's', 'small', 'sub', 'sup', 'mark', 'br', 'hr', 'table', 'caption', 'colgroup', 'col', 'thead', 'tbody',
    'tfoot', 'tr', 'th', 'td', 'style', 'canvas', 'img', 'form', 'button', 'input', 'select', 'option', 'optgroup',
    'textarea', 'label', 'fieldset', 'legend', 'progress', 'meter', 'output', 'details', 'summary',
  ],
  attributes: [
    'id', 'class', 'style', 'title', 'lang', 'dir', 'hidden', 'tabindex', 'role', 'alt', 'width', 'height', 'for',
    'name', 'type', 'value', 'placeholder', 'checked', 'disabled', 'readonly', 'required', 'min', 'max', 'step',
    'multiple', 'selected', 'rows', 'cols', 'maxlength', 'minlength', 'open', 'colspan', 'rowspan', 'scope', 'src',
  ],
  attributePrefixes: ['aria-', 'data-'],
  inputTypes: ['text', 'search', 'number', 'range', 'checkbox', 'radio', 'color', 'date', 'time', 'email', 'tel', 'url', 'button', 'submit', 'reset'],
  pictureTypes: ['image/png', 'image/jpeg', 'image/webp'],
} as const

/**
 * What no in-app view's style may hold, in a `style` element or attribute,
 * as the app and the frame's script read each (`viewStyleRefused`):
 * `text-security`, with any prefix (`-webkit-text-security`), however it is
 * written (in capitals, with CSS escapes, between comments). It draws what a
 * person types as a password field's dots, and a view never dresses a field
 * as a password box: a page of an extension's that asks for a password is
 * what the frame exists to prevent. A view whose style holds it is not drawn.
 * The word is refused as a name of its own wherever it stands, so a class of
 * that exact name is refused too; `--text-security-hint` or `.no-text-security`
 * is not.
 * @example
 * ```ts
 * import { VIEW_STYLE } from 'songstress/ui/reader'
 *
 * console.log(VIEW_STYLE.refused.test('input { -webkit-text-security: disc }')) // true
 * ```
 */
export const VIEW_STYLE = {
  /** A CSS escape: a backslash and one to six hex digits (with the one space
   * that may end them), or a backslash and any other character. */
  escape: /\\(?:([0-9a-fA-F]{1,6})(?:\r\n|[ \t\r\n\f])?|([\s\S]))/g,
  /** The refused name, in lower case with its escapes read: any vendor's prefix, then `text-security`. */
  refused: /(?:^|[^a-z0-9_-])(?:-[a-z0-9]+-)?text-security(?![a-z0-9_-])/,
} as const

/** A CSS escape's character: U+FFFD for none, as an engine reads it. */
const escaped = (_match: string, hex: string | undefined, char: string | undefined): string => {
  if (hex === undefined) return char ?? ''
  const code = Number.parseInt(hex, 16)
  return code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff) ? '\uFFFD' : String.fromCodePoint(code)
}

/**
 * Whether a view's style holds what `VIEW_STYLE` refuses: its escapes read,
 * in lower case. The app refuses the view (it is not drawn), the frame's
 * script ends it, and `songstress check` warns `VIEW_TEXT_SECURITY`.
 * @param css - The text of one `style` element or attribute, as the HTML parser hands it on.
 * @example
 * ```ts
 * import { viewStyleRefused } from 'songstress/ui/reader'
 *
 * console.log(viewStyleRefused('#pin { -webkit-text-\\73 ecurity: disc }'), viewStyleRefused('p { color: red }')) // true false
 * ```
 */
export function viewStyleRefused(css: string): boolean {
  return VIEW_STYLE.refused.test(viewStyleUnescaped(css).toLowerCase())
}

/**
 * A view's style with its CSS escapes read, as an engine reads them (a code
 * point that is none, U+FFFD): the text every rule of `VIEW_STYLE`, and the
 * app's reading of a style's pictures, is held to.
 * @param css - The text of one `style` element or attribute, as the HTML parser hands it on.
 * @example
 * ```ts
 * import { viewStyleUnescaped } from 'songstress/ui/reader'
 *
 * console.log(viewStyleUnescaped('p { background: url(d\\61 ta:image/png;base64,AA) }')) // p { background: url(data:image/png;base64,AA) }
 * ```
 */
export function viewStyleUnescaped(css: string): string {
  return css.replace(VIEW_STYLE.escape, escaped)
}

/**
 * The CSS variables an in-app view is handed, each `--songstress-` and a
 * token of the theme that is on (dots as dashes), with the app's font, its
 * monospace font, its corner radius and its focus ring: so a view's own CSS
 * can look like the app with `var(--songstress-text)`. The document's root
 * also carries the class `dark` or `light`, and `reduced-motion` while the
 * person asks for less motion.
 * @example
 * ```ts
 * import { VIEW_TOKENS } from 'songstress/ui/reader'
 *
 * const css = `button { background: var(${VIEW_TOKENS[0]}) }`
 * ```
 */
export const VIEW_TOKENS = [
  '--songstress-background',
  '--songstress-surface',
  '--songstress-surface-raised',
  '--songstress-surface-hover',
  '--songstress-border',
  '--songstress-text',
  '--songstress-text-muted',
  '--songstress-text-faint',
  '--songstress-accent',
  '--songstress-accent-fill',
  '--songstress-accent-fill-pressed',
  '--songstress-accent-on-fill',
  '--songstress-success',
  '--songstress-warning',
  '--songstress-danger',
  '--songstress-info',
  '--songstress-font',
  '--songstress-font-mono',
  '--songstress-radius',
  '--songstress-focus',
] as const

/**
 * A node of a view's file as an HTML parser builds it, in what the browser's DOM and a parser's own tree (parse5's)
 * both give: so the app and `songstress check` read one file alike (`viewWeight`). An element has a `tagName`; a
 * text holds its characters in `nodeValue` (the DOM) or `value` (parse5); an element's attributes are its
 * `attributes` (the DOM) or `attrs` (parse5).
 */
export interface ViewTreeNode {
  readonly nodeName: string
  readonly tagName?: string
  readonly childNodes?: ArrayLike<ViewTreeNode>
  readonly nodeValue?: string | null
  readonly value?: unknown
  readonly attributes?: ArrayLike<{ readonly name: string; readonly value: string }>
  readonly attrs?: ArrayLike<{ readonly name: string; readonly value: string }>
}

/** What an app holds a view's file to, read from the file as parsed (`viewWeight`). */
export interface ViewWeight {
  /** Every element of its body, and each `style` element of its head: held to `VIEW_CAPS.elements`. */
  readonly elements: number
  /** The characters of those `style` elements and of their `style` attributes: held to `VIEW_CAPS.styleChars`. */
  readonly styleChars: number
  /** Whether one of those holds what `VIEW_STYLE` refuses: then the view is not drawn. */
  readonly passwordStyle: boolean
}

const tagOf = (node: ViewTreeNode | undefined): string => node?.tagName?.toLowerCase() ?? ''

const childrenOf = (node: ViewTreeNode | undefined): ViewTreeNode[] => (node?.childNodes ? Array.from(node.childNodes) : [])

/** A text node's characters, in the DOM or a parser's tree; nothing for another node. */
const textOf = (node: ViewTreeNode): string => (node.nodeName === '#text' ? (node.nodeValue ?? (typeof node.value === 'string' ? node.value : '')) : '')

/** An element's `style` attribute, if it has one. */
function styleAttribute(element: ViewTreeNode): string | undefined {
  const all = element.attributes ?? element.attrs
  for (let at = 0; all && at < all.length; at += 1) if (all[at]?.name === 'style') return all[at]?.value
  return undefined
}

/** Each element under `root`, in document order, with no recursion (a file may nest thousands deep). */
function eachElementUnder(root: ViewTreeNode, visit: (element: ViewTreeNode) => void): void {
  const stack = childrenOf(root).reverse()
  for (let node = stack.pop(); node; node = stack.pop()) {
    if (node.tagName === undefined) continue
    visit(node)
    const children = childrenOf(node)
    for (let at = children.length - 1; at >= 0; at -= 1) stack.push(children[at] as ViewTreeNode)
  }
}

/**
 * What an app holds an in-app view's file to, read from the file as a browser parses it: its elements (every element
 * of its body, its scripts among them, and each `style` element of its head; a table's implied `tbody` counts, and
 * a `<` in a sheet, a comment or an attribute does not), its characters of style, and whether its style dresses a
 * field as a password box (`viewStyleRefused`). The app and `songstress check` and `build` count by this, the app
 * on its own parser's document, the command on parse5's, so a file the one takes the other takes.
 * @param document - The view's file, parsed: the DOM's `Document`, or parse5's `parse(file, { scriptingEnabled: false })`.
 * @example
 * ```ts
 * import { viewWeight } from 'songstress/ui/reader'
 *
 * // In a page: viewWeight(new DOMParser().parseFromString(file, 'text/html')). By hand, `<p style="color: red">`:
 * const p = { nodeName: 'P', tagName: 'P', attributes: [{ name: 'style', value: 'color: red' }] }
 * const html = { nodeName: 'HTML', tagName: 'HTML', childNodes: [{ nodeName: 'HEAD', tagName: 'HEAD' }, { nodeName: 'BODY', tagName: 'BODY', childNodes: [p] }] }
 * console.log(viewWeight({ nodeName: '#document', childNodes: [html] })) // { elements: 1, styleChars: 10, passwordStyle: false }
 * ```
 */
export function viewWeight(document: ViewTreeNode): ViewWeight {
  let elements = 0
  let styleChars = 0
  let passwordStyle = false
  const weigh = (element: ViewTreeNode) => {
    elements += 1
    const sheet = tagOf(element) === 'style' ? childrenOf(element).map(textOf).join('') : undefined
    for (const style of [sheet, styleAttribute(element)]) {
      if (style === undefined) continue
      styleChars += style.length
      passwordStyle ||= viewStyleRefused(style)
    }
  }
  for (const part of childrenOf(childrenOf(document).find((node) => tagOf(node) === 'html'))) {
    if (tagOf(part) === 'body') eachElementUnder(part, weigh)
    if (tagOf(part) === 'head') {
      eachElementUnder(part, (element) => {
        if (tagOf(element) === 'style') weigh(element)
      })
    }
  }
  return { elements, styleChars, passwordStyle }
}

/** A picture an `img` of a view shows: a library cover or one of the
 * package's own images, as the `Image` component names them. The app finds
 * and fetches it; a view never names an address. */
export type ViewImage = { cover: LibraryType; id: string } | { asset: string }

/**
 * What a view's picture may name, as the frame's script and the app read it
 * (`readViewImage`): a cover of one of these kinds of the library by its id
 * (letters and digits, as the server makes them), or one of the package's
 * own images by its path. A picture of any other shape stops the view's code.
 * @example
 * ```ts
 * import { VIEW_IMAGE } from 'songstress/ui/reader'
 *
 * console.log(VIEW_IMAGE.id.test('4uLU6hMCjMI75M1A2tKUQC'), VIEW_IMAGE.id.test('https://example.com/a.png')) // true false
 * ```
 */
export const VIEW_IMAGE = {
  /** The kinds of the library a cover is of. */
  covers: ['song', 'album', 'artist', 'playlist'],
  /** A library id. */
  id: /^[A-Za-z0-9]{1,64}$/,
  /** An image's path in the package: names between forward slashes, none
   * empty or ending in a dot or a space, and none of the characters a file
   * system or an address treats specially (the manifest's rule for a path). */
  asset: /^(?:[^/\\:*?"<>|%#]*[^/\\:*?"<>|%#. ]\/)*[^/\\:*?"<>|%#]*[^/\\:*?"<>|%#. ]$/,
  /** An image's path in the package, in characters. */
  assetChars: 200,
} as const

/** One change of a patch: an element, by its id, and what of it changes. */
export type ViewPatchOp =
  | [id: string, field: 'text' | 'class', value: string]
  | [id: string, field: 'hidden', value: boolean]
  | [id: string, field: 'value', value: string | number | boolean]
  | [id: string, field: 'image', value: ViewImage | null]

/** The theme handed to a view: dark or light, and the values of `VIEW_TOKENS`. */
export interface ViewTheme {
  mode: 'dark' | 'light'
  tokens: Record<string, string>
}

/** What the person did, or what changed around the view, as its code hears it. */
export type ViewEvent =
  | { type: 'click'; id: string; x: number; y: number }
  | { type: 'input'; id: string; value: string; checked?: boolean }
  | { type: 'change'; id: string; value: string; checked?: boolean }
  | { type: 'submit'; id: string }
  | { type: 'key'; kind: 'down' | 'up'; id?: string; key: string; code: string; alt: boolean; ctrl: boolean; meta: boolean; shift: boolean; repeat: boolean }
  | ({ type: 'pointer'; id: string } & CanvasPointer)
  | { type: 'resize'; width: number; height: number }
  | { type: 'theme'; theme: ViewTheme }
  | { type: 'motion'; reduced: boolean }
  | { type: 'message'; data: unknown }

/** What the frame tells a view's code once, before any event: which view,
 * opened with what, at what size, in which theme, and whether it may draw on
 * a canvas here. Changes come after as events (`resize`, `theme`, `motion`). */
export interface ViewStart {
  t: 'view'
  view: string
  params: Record<string, string>
  size: { width: number; height: number }
  theme: ViewTheme
  reducedMotion: boolean
  canvas: boolean
}

/** What the frame's script hands a view's worker, on the worker's own
 * channel (not the bridge's text): the start, an event, and a canvas's tick,
 * a frame wanted of the canvas whose element has that id. */
export type ViewFrameMessage =
  | ViewStart
  | { t: 'event'; event: ViewEvent }
  | { t: 'tick'; canvas: string; tick: number; frame: { width: number; height: number; pixelRatio: number; time: number } }

/** What a view's worker hands the frame's script, on the same channel: a
 * patch, a canvas it draws on (or no longer does), and a frame drawn for a
 * tick, as a bitmap. Anything else stops the worker. */
export type ViewWorkerMessage =
  | { t: 'patch'; ops: ViewPatchOp[] }
  | { t: 'canvas'; id: string; context: '2d' | 'webgl2'; motion: 'decorative' | 'essential'; pointer: boolean }
  | { t: 'canvas'; id: string; off: true }
  | { t: 'frame'; canvas: string; tick: number; bitmap: unknown }

/** A patch as the frame's script reads it: the changes to apply, or why it
 * refuses the patch (and, with it, stops the worker). */
export type ViewPatchRead = { ok: true; ops: ViewPatchOp[] } | { ok: false; why: string }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const COVERS: readonly unknown[] = VIEW_IMAGE.covers

/**
 * A view's picture as the frame's script and the app read it: a cover of
 * the library (one of `VIEW_IMAGE.covers`, by a library id) or one of the
 * package's images (a plain path in the package); `null`, no picture; and
 * `undefined` for anything else, which names no address the app would load.
 * @param value - The `image` change's value.
 * @example
 * ```ts
 * import { readViewImage } from 'songstress/ui/reader'
 *
 * console.log(readViewImage({ cover: 'album', id: '4uLU6hMCjMI75M1A2tKUQC' })) // { cover: 'album', id: '4uLU6hMCjMI75M1A2tKUQC' }
 * console.log(readViewImage({ cover: 'coverArt', id: 'https://example.com/a.png' })) // undefined
 * ```
 */
export function readViewImage(value: unknown): ViewImage | null | undefined {
  if (value === null) return null
  if (!isRecord(value)) return undefined
  const keys = Object.keys(value).sort().join(',')
  if (keys === 'asset' && typeof value.asset === 'string' && value.asset.length <= VIEW_IMAGE.assetChars && VIEW_IMAGE.asset.test(value.asset)) {
    return { asset: value.asset }
  }
  if (keys === 'cover,id' && COVERS.includes(value.cover) && typeof value.id === 'string' && VIEW_IMAGE.id.test(value.id)) {
    return { cover: value.cover as LibraryType, id: value.id }
  }
  return undefined
}

const isText = (value: unknown, most: number): value is string => typeof value === 'string' && value.length <= most

/** A change of one field: its value as kept, or why it is refused. */
type FieldRead = (change: unknown) => { value: ViewPatchOp[2] } | string

const FIELDS: ReadonlyMap<string, FieldRead> = new Map<string, FieldRead>([
  ['text', (change) => (isText(change, VIEW_CAPS.textChars) ? { value: change } : `a text change is a text of at most ${VIEW_CAPS.textChars} characters`)],
  ['class', (change) => (isText(change, VIEW_CAPS.classChars) ? { value: change } : `a class change is a text of at most ${VIEW_CAPS.classChars} characters`)],
  ['hidden', (change) => (typeof change === 'boolean' ? { value: change } : 'a hidden change is true or false')],
  [
    'value',
    (change) =>
      typeof change === 'boolean' || (typeof change === 'number' && Number.isFinite(change)) || isText(change, VIEW_CAPS.textChars)
        ? { value: change }
        : 'a value change is a text, a number or true or false',
  ],
  [
    'image',
    (change) => {
      const image = readViewImage(change)
      return image === undefined ? 'an image change is { cover, id } of a library id, { asset } or null' : { value: image }
    },
  ],
])

/**
 * What one change counts toward a patch's `VIEW_CAPS.patchChars`, as the
 * frame counts it (its count is the contract): the element's id, and the
 * text the change carries (a text, a class or a value that is text; a
 * picture's kind and id, or its path).
 * @param op - One change of a patch.
 * @example
 * ```ts
 * import { viewOpChars } from 'songstress/ui/reader'
 *
 * console.log(viewOpChars(['count', 'text', '3 plays'])) // 12
 * ```
 */
export function viewOpChars(op: ViewPatchOp): number {
  const value = op[2]
  if (typeof value === 'string') return op[0].length + value.length
  if (value && typeof value === 'object') return op[0].length + ('asset' in value ? value.asset.length : value.cover.length + value.id.length)
  return op[0].length
}

/** One change, or why it is refused. */
function opOf(value: unknown): ViewPatchOp | string {
  if (!Array.isArray(value) || value.length !== 3) return 'a change is [id, field, value]'
  const [id, field, change] = value as unknown[]
  if (typeof id !== 'string' || id.length === 0 || id.length > 200) return 'an id is a text of 1 to 200 characters'
  const read = typeof field === 'string' ? FIELDS.get(field) : undefined
  if (!read) return 'a change is to text, class, hidden, value or image'
  const kept = read(change)
  return typeof kept === 'string' ? kept : ([id, field, kept.value] as ViewPatchOp)
}

/**
 * A patch as the frame's script reads what a view's worker posted: its
 * changes, or why it is refused whole (more than `VIEW_CAPS.patchOps`
 * changes, more than `VIEW_CAPS.patchChars` characters counted as
 * `viewOpChars` counts them, or one change of another shape).
 * @param value - What the worker posted.
 * @example
 * ```ts
 * import { readViewPatch } from 'songstress/ui/reader'
 *
 * console.log(readViewPatch({ t: 'patch', ops: [['count', 'text', '3']] }).ok) // true
 * console.log(readViewPatch({ t: 'patch', ops: [['link', 'href', 'https://example.com']] }).ok) // false
 * ```
 */
export function readViewPatch(value: unknown): ViewPatchRead {
  if (!isRecord(value) || value.t !== 'patch' || !Array.isArray(value.ops)) return { ok: false, why: 'a patch is { t: "patch", ops }' }
  if (value.ops.length > VIEW_CAPS.patchOps) return { ok: false, why: `a patch holds ${VIEW_CAPS.patchOps} changes at most` }
  const ops: ViewPatchOp[] = []
  let chars = 0
  for (const raw of value.ops as unknown[]) {
    const op = opOf(raw)
    if (typeof op === 'string') return { ok: false, why: op }
    chars += viewOpChars(op)
    ops.push(op)
  }
  return chars > VIEW_CAPS.patchChars ? { ok: false, why: `a patch holds ${VIEW_CAPS.patchChars} characters at most, its ids and texts together` } : { ok: true, ops }
}
