import type {
  Action,
  ConfirmAction,
  Destination,
  InputAction,
  NotifyAction,
  OwnPage,
  PickAction,
  PickItem,
  Playable,
  ShareAction,
  ToastAction,
  UploadAction,
  UploadKind,
} from '../api/index'
import { listOf, numberOf, objectOf, stringsOf, textOf } from './json'
import { UI_CAPS as CAPS } from './caps'
import { uploadFolder } from './files'
import { capped, choice, clipped, flag, imageOf, LIBRARY_TYPES, put, spendOne, webAddress, type Reading } from './read'
import type { DrawnMenuEntry, Handled, HandledButton, HandledConfirm, HandlerRef } from './types'

/**
 * What a tap does, read from an extension's tree: an action is data, and an
 * app carries out only the kinds it knows (SPEC.md section 10). One it
 * cannot read is no action at all. A question (a confirm, a pick, an input,
 * an upload, a notice) may lead to one more, and no further.
 */

type ActionReader = (raw: Record<string, unknown>, asked: number) => Action | null

/** A question may lead to one more question, and no further. */
const MAX_QUESTIONS = 2

/** How many values a destination's `params` may hold. */
const MAX_PARAMS = 20

const TOAST_TONES: readonly NonNullable<ToastAction['tone']>[] = ['default', 'success', 'warning', 'danger']
const NOTICE_TONES: readonly NonNullable<NotifyAction['tone']>[] = ['info', 'success', 'warning', 'danger']

/** Songs by id, or everything of one album, artist or playlist. */
export function playableOf(value: unknown): Playable | null {
  const raw = objectOf(value)
  const songIds = stringsOf(raw.songIds).slice(0, CAPS.items)
  if (songIds.length > 0) return { songIds }
  const albumId = textOf(raw.albumId)
  if (albumId) return { albumId }
  const artistId = textOf(raw.artistId)
  if (artistId) return { artistId }
  const playlistId = textOf(raw.playlistId)
  return playlistId ? { playlistId } : null
}

/** A page's parameters: text by name, and nothing else. */
function paramsOf(value: unknown): Record<string, string> | undefined {
  const entries = Object.entries(objectOf(value))
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .slice(0, MAX_PARAMS)
    .map(([name, text]) => [clipped(name, 40), clipped(text, CAPS.text)])
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

/** The extension's own places in Songstress's pages (API 0.1.17): the member's in Settings, what it asks of them in
 * Privacy (0.1.18), the admin's in Manage. */
const OWN_PAGES: readonly OwnPage[] = ['settings', 'privacy', 'manage']

/** What a source finds that has a page of its own in Songstress (API 0.1.18). */
const CATALOG_KINDS = ['album', 'artist', 'playlist'] as const

/** The longest id a source is asked for (the server's lookups). */
const MAX_CATALOG_ID = 200

/** Where a tap leads: one of the extension's own pages or views,
 * Songstress's page for something one of its sources finds or for something
 * in the library, or the extension's own place in Settings, Privacy or
 * Manage. */
function destinationOf(value: unknown): Destination | null {
  const raw = objectOf(value)
  const own = choice(raw.extension, OWN_PAGES)
  if (own) return { extension: own }
  const params = paramsOf(raw.params)
  const page = clipped(raw.page, 40)
  if (page) return params ? { page, params } : { page }
  const view = clipped(raw.view, 40)
  if (view) return params ? { view, params } : { view }
  const id = textOf(raw.id)
  const catalog = choice(raw.catalog, CATALOG_KINDS)
  if (catalog) {
    const source = clipped(raw.source, 40)
    return source && id ? { catalog, source, id: clipped(id, MAX_CATALOG_ID) } : null
  }
  const library = choice(raw.library, LIBRARY_TYPES)
  return library && id ? { library, id } : null
}

function shareOf(raw: Record<string, unknown>): Action | null {
  const action: ShareAction = { type: 'share' }
  put(action, 'title', clipped(raw.title))
  put(action, 'text', clipped(raw.text, CAPS.text))
  put(action, 'url', webAddress(raw.url))
  return action.text || action.url ? action : null
}

/** A question first, then what `read` makes of the answer's action. */
function confirmOf<Then>(raw: Record<string, unknown>, asked: number, read: (value: unknown, asked: number) => Then | null) {
  const title = clipped(raw.title)
  const then = asked < MAX_QUESTIONS ? read(raw.action, asked + 1) : null
  if (!title || !then) return null
  const action: Omit<ConfirmAction, 'action'> & { action: Then } = { type: 'confirm', title, action: then }
  put(action, 'message', clipped(raw.message, CAPS.text))
  put(action, 'confirm', clipped(raw.confirm, 40))
  put(action, 'destructive', flag(raw.destructive))
  return action
}

/** What a pick and an input share: a title and the command handed the
 * answer, with its input; null without them, or a question too deep. */
function askOf(raw: Record<string, unknown>, asked: number): { title: string; command: string; input?: unknown } | null {
  const title = clipped(raw.title)
  const command = clipped(raw.command, 40)
  if (!title || !command || asked >= MAX_QUESTIONS) return null
  return raw.input === undefined ? { title, command } : { title, command, input: raw.input }
}

function pickItemOf(value: unknown): PickItem | null {
  const raw = objectOf(value)
  const id = clipped(raw.id)
  const title = clipped(raw.title)
  if (!id || !title) return null
  const item: PickItem = { id, title }
  put(item, 'subtitle', clipped(raw.subtitle, 200))
  put(item, 'icon', clipped(raw.icon, 40))
  put(item, 'image', imageOf(raw.image))
  put(item, 'picked', flag(raw.picked))
  return item
}

/** A pick of more items than the cap is no action at all. */
function pickOf(raw: Record<string, unknown>, asked: number): Action | null {
  const ask = askOf(raw, asked)
  const listed = listOf(raw.items)
  if (!ask || listed.length > CAPS.options) return null
  const items = listed.map(pickItemOf).filter((item): item is PickItem => item !== null)
  if (items.length === 0) return null
  const action: PickAction = { type: 'pick', title: ask.title, items, command: ask.command }
  put(action, 'placeholder', clipped(raw.placeholder))
  put(action, 'many', flag(raw.many))
  if (ask.input !== undefined) action.input = ask.input
  return action
}

function inputOf(raw: Record<string, unknown>, asked: number): Action | null {
  const ask = askOf(raw, asked)
  if (!ask) return null
  const action: InputAction = { type: 'input', title: ask.title, command: ask.command }
  put(action, 'prompt', clipped(raw.prompt, 400))
  put(action, 'placeholder', clipped(raw.placeholder))
  put(action, 'value', clipped(raw.value, CAPS.text))
  put(action, 'multiline', flag(raw.multiline))
  const maxLength = numberOf(raw.maxLength)
  if (maxLength !== null && maxLength >= 1) action.maxLength = Math.min(CAPS.text, Math.floor(maxLength))
  put(action, 'required', flag(raw.required))
  put(action, 'submit', clipped(raw.submit, 40))
  if (ask.input !== undefined) action.input = ask.input
  return action
}

/** What an upload takes, in this order. */
const UPLOAD_KINDS: readonly UploadKind[] = ['image', 'json', 'text']

/** An upload: what it takes (at least one), the command handed what was
 * kept; null without them, with a folder the store would refuse, or a
 * question too deep. */
function uploadOf(raw: Record<string, unknown>, asked: number): Action | null {
  const command = clipped(raw.command, 40)
  const named = stringsOf(raw.accept)
  const accept = UPLOAD_KINDS.filter((kind) => named.includes(kind))
  const folder = uploadFolder(raw.folder)
  if (!command || accept.length === 0 || folder === null || asked >= MAX_QUESTIONS) return null
  const action: UploadAction = { type: 'upload', accept, command }
  put(action, 'title', clipped(raw.title))
  if (folder) action.folder = folder
  put(action, 'many', flag(raw.many))
  if (raw.input !== undefined) action.input = raw.input
  return action
}

/** A notice: its buttons each one more question deep, at most two. */
function notifyOf(raw: Record<string, unknown>, asked: number): Action | null {
  const title = clipped(raw.title)
  const listed = listOf(raw.buttons)
  if (!title || asked >= MAX_QUESTIONS || listed.length > CAPS.buttons) return null
  const action: NotifyAction = { type: 'notify', title }
  put(action, 'message', clipped(raw.message, 400))
  put(action, 'tone', choice(raw.tone, NOTICE_TONES))
  const buttons = listed.flatMap((item) => {
    const button = objectOf(item)
    const label = clipped(button.title, 40)
    const then = actionOf(button.action, asked + 1)
    return label && then ? [{ title: label, action: then }] : []
  })
  if (buttons.length > 0) action.buttons = buttons
  return action
}

const READERS: ReadonlyMap<string, ActionReader> = new Map<string, ActionReader>([
  [
    'invoke',
    (raw) => {
      const command = clipped(raw.command, 40)
      if (!command) return null
      return raw.input === undefined ? { type: 'invoke', command } : { type: 'invoke', command, input: raw.input }
    },
  ],
  [
    'navigate',
    (raw) => {
      const to = destinationOf(raw.to)
      if (!to) return null
      return raw.present === 'sheet' ? { type: 'navigate', to, present: 'sheet' } : { type: 'navigate', to }
    },
  ],
  [
    'play',
    (raw) => {
      const what = playableOf(raw.what)
      return what ? { type: 'play', what } : null
    },
  ],
  [
    'queue',
    (raw) => {
      const what = playableOf(raw.what)
      if (!what) return null
      return raw.next === true ? { type: 'queue', what, next: true } : { type: 'queue', what }
    },
  ],
  [
    'openUrl',
    (raw) => {
      const url = webAddress(raw.url)
      return url ? { type: 'openUrl', url } : null
    },
  ],
  [
    'copy',
    (raw) => {
      const text = clipped(raw.text, CAPS.text)
      return text ? { type: 'copy', text } : null
    },
  ],
  ['share', shareOf],
  [
    'toast',
    (raw) => {
      const message = clipped(raw.message, 200)
      if (!message) return null
      const tone = choice(raw.tone, TOAST_TONES)
      return tone ? { type: 'toast', message, tone } : { type: 'toast', message }
    },
  ],
  ['confirm', (raw, asked) => confirmOf(raw, asked, actionOf)],
  ['refresh', () => ({ type: 'refresh' })],
  ['pick', pickOf],
  ['input', inputOf],
  ['upload', uploadOf],
  ['notify', notifyOf],
])

/** The action `value` describes; null when this app cannot carry it out. */
export function actionOf(value: unknown, asked = 0): Action | null {
  const raw = objectOf(value)
  return READERS.get(textOf(raw.type))?.(raw, asked) ?? null
}

/** The largest handler id: a whole number JSON carries exactly. */
const MAX_HANDLER = Number.MAX_SAFE_INTEGER

/** `{ "$handler": n }` read: n a whole number from 1; anything else there is
 * no handler. */
function handlerOf(raw: Record<string, unknown>): HandlerRef | null {
  const id = raw.$handler
  return typeof id === 'number' && Number.isInteger(id) && id >= 1 && id <= MAX_HANDLER ? { $handler: id } : null
}

function handledAt(value: unknown, asked: number): Handled | null {
  const raw = objectOf(value)
  if (Object.hasOwn(raw, '$handler')) return handlerOf(raw)
  if (raw.type === 'confirm') return confirmOf<Handled>(raw, asked, handledAt) as HandledConfirm | null
  return actionOf(value, asked)
}

/**
 * What a control does, as an app reads it from a drawn tree: an action, a
 * function of the extension's client code by the id its mount gave it
 * (`{ $handler: n }`, which the app sends back to that mount as an event),
 * or a `confirm` around either; null when it is neither. A server-rendered
 * tree never holds a handler reference: the server's reader drops one.
 * @param value - What the tree holds where a handler stands.
 * @example
 * ```ts
 * import { handledOf } from 'songstress/ui/reader'
 *
 * handledOf({ $handler: 4 }) // { $handler: 4 }
 * handledOf({ type: 'toast', message: 'Saved' }) // the action, as readAction reads it
 * handledOf({ $handler: 1.5 }) // null
 * ```
 */
export function handledOf(value: unknown): Handled | null {
  return handledAt(value, 0)
}

/** What a handler place holds, read, its function counted against the
 * tree's cap. */
export function handlerIn(value: unknown, reading: Reading): Handled | undefined {
  if (value === undefined || value === null) return undefined
  const handled = handledOf(value)
  if (!handled) return undefined
  if (holdsFunction(handled)) spendOne(reading, 'handlers')
  return handled
}

/** A function of client code and nothing else (a canvas's `draw`), counted
 * against the tree's cap. */
export function referenceIn(value: unknown, reading: Reading): HandlerRef | undefined {
  const handler = handlerOf(objectOf(value))
  if (!handler) return undefined
  spendOne(reading, 'handlers')
  return handler
}

/** Whether a handler is a function of client code: a reference, or a
 * question around one. */
function holdsFunction(handled: Handled): boolean {
  if ('$handler' in handled) return true
  return handled.type === 'confirm' && holdsFunction(handled.action)
}

/**
 * The action a control's handler runs on the server, with the value the
 * person chose in it: an `invoke` is handed the value as `input.value` (an
 * `input` that is an object gains it, any other becomes `{ value }`), and a
 * `confirm` around an `invoke` hands it on to that `invoke`. Any other action
 * runs as written, without the value. The server refuses an input of more
 * than 64 KiB, as for any action.
 * @param action - The control's `onChange`, `onSubmit`, `onSelect` or `onExpand`.
 * @param value - What the control now holds (section 3 of SPEC.md's declared interface).
 * @example
 * ```ts
 * import { withValue } from 'songstress/ui/reader'
 *
 * withValue({ type: 'invoke', command: 'set', input: { key: 'loud' } }, true)
 * // { type: 'invoke', command: 'set', input: { key: 'loud', value: true } }
 * ```
 */
export function withValue(action: Action, value: unknown): Action {
  if (action.type === 'confirm') return { ...action, action: withValue(action.action, value) }
  if (action.type !== 'invoke') return action
  const input = action.input
  const joined = input !== null && typeof input === 'object' && !Array.isArray(input) ? { ...input, value } : { value }
  return { ...action, input: joined }
}

/** A menu's entries: each a title and what it does. One that does nothing
 * here is left out. */
export function menuOf(value: unknown, reading: Reading): DrawnMenuEntry[] {
  const entries: DrawnMenuEntry[] = []
  for (const item of capped(value, CAPS.menu)) {
    const raw = objectOf(item)
    const title = clipped(raw.title)
    const action = handlerIn(raw.action, reading)
    if (!title || !action) continue
    const entry: DrawnMenuEntry = { title, action }
    put(entry, 'icon', clipped(raw.icon, 40))
    put(entry, 'destructive', flag(raw.destructive))
    entries.push(entry)
  }
  return entries
}

/** A button of a banner or an empty state: a title and what it does. */
export function buttonOf(value: unknown, reading: Reading): HandledButton | undefined {
  const raw = objectOf(value)
  const title = clipped(raw.title)
  const action = handlerIn(raw.action, reading)
  return title && action ? { title, action } : undefined
}
