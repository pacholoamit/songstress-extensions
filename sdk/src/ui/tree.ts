import type { Action, DateField, Field, PickerField, SliderField, TextField } from '../api/index'
import { numberOf, objectOf, textOf } from './json'
import { actionOf, handlerIn } from './actions'
import { blocksOf, cardsOf, nodesOf, rowsOf } from './blocks'
import { emptyStateOf, spriteBlock } from './media'
import {
  capped,
  choice,
  clipped,
  flag,
  fraction,
  newReading,
  put,
  putDays,
  rangeOf,
  readEach,
  spend,
  TooLarge,
  unknownNode,
  type Readers,
  type Reading,
} from './read'
import { UI_CAPS as CAPS } from './caps'
import { TONES } from './tokens'
import type {
  AssetSize,
  DrawnDetail,
  DrawnField,
  DrawnForm,
  DrawnGrid,
  DrawnList,
  DrawnPanel,
  DrawnScreen,
  DrawnStatus,
  DrawnTree,
  TreeRead,
} from './types'

/**
 * An extension's page or panel, read from what the server answered into what
 * an app draws (SPEC.md section 10). The tree is untrusted data: every node
 * is rebuilt field by field, a node of a type the reader does not know is kept
 * as "needs a newer app", and a tree over a cap is not drawn. Every app reads
 * a tree with this reader, and an extension's own tests can too: what it
 * keeps is what Songstress draws.
 */

type Raw = Record<string, unknown>

// ── form fields ──────────────────────────────────────────────────────────────

/** What every field has; null when it has no name or no label. */
function fieldBase(raw: Raw): { name: string; label: string; help?: string } | null {
  const name = clipped(raw.name, 40)
  const label = clipped(raw.label)
  if (!name || !label) return null
  const help = clipped(raw.help, 400)
  return help ? { name, label, help } : { name, label }
}

function textField(raw: Raw): TextField | null {
  const base = fieldBase(raw)
  if (!base) return null
  const field: TextField = { type: 'text-field', ...base }
  put(field, 'value', clipped(raw.value, CAPS.text))
  put(field, 'placeholder', clipped(raw.placeholder))
  put(field, 'multiline', flag(raw.multiline))
  put(field, 'required', flag(raw.required))
  const maxLength = numberOf(raw.maxLength)
  if (maxLength !== null && maxLength >= 1) field.maxLength = Math.min(CAPS.text, Math.floor(maxLength))
  return field
}

const toggle =
  (type: 'switch' | 'checkbox') =>
  (raw: Raw): Field | null => {
    const base = fieldBase(raw)
    if (!base) return null
    const value = flag(raw.value)
    return value === undefined ? { type, ...base } : { type, ...base, value }
  }

function sliderField(raw: Raw): SliderField | null {
  const base = fieldBase(raw)
  const range = rangeOf(raw)
  if (!base || !range) return null
  const field: SliderField = { type: 'slider', ...base, minimum: range.minimum, maximum: range.maximum }
  put(field, 'value', range.value)
  put(field, 'step', range.step)
  return field
}

function pickerField(raw: Raw): PickerField | null {
  const base = fieldBase(raw)
  const options = capped(raw.options, CAPS.options)
    .map((item) => ({ value: clipped(objectOf(item).value), title: clipped(objectOf(item).title) }))
    .filter((option) => option.value && option.title)
  if (!base || options.length === 0) return null
  const field: PickerField = { type: 'picker', ...base, options }
  const value = textOf(raw.value)
  if (options.some((option) => option.value === value)) field.value = value
  return field
}

function dateField(raw: Raw): DateField | null {
  const base = fieldBase(raw)
  if (!base) return null
  const field: DateField = { type: 'date-picker', ...base }
  putDays(field, raw)
  return field
}

const FIELDS: Readers<Field> = new Map<string, (raw: Raw) => Field | null>([
  ['text-field', textField],
  ['switch', toggle('switch')],
  ['checkbox', toggle('checkbox')],
  ['slider', sliderField],
  ['picker', pickerField],
  ['date-picker', dateField],
])

// ── screens ──────────────────────────────────────────────────────────────────

/** What a list, a grid and a tree share: a search field, and what shows
 * with nothing to show. */
function putSearchAndEmpty(screen: DrawnList | DrawnGrid | DrawnTree, raw: Raw, reading: Reading): void {
  if (raw.search !== undefined && raw.search !== null) {
    const placeholder = clipped(objectOf(raw.search).placeholder)
    screen.search = placeholder ? { placeholder } : {}
  }
  put(screen, 'empty', emptyStateOf(raw.empty, reading))
}

/** What a list and a grid share beside their sections. */
function putListParts(screen: DrawnList | DrawnGrid, raw: Raw, reading: Reading): void {
  putSearchAndEmpty(screen, raw, reading)
  put(screen, 'nextCursor', clipped(raw.nextCursor, 400))
}

/** A screen's sections, each read by `items`. */
function sectionsOf<Section>(value: unknown, reading: Reading, read: (raw: Raw, title: string) => Section): Section[] {
  return capped(value, CAPS.sections).map((item) => {
    spend(reading)
    const raw = objectOf(item)
    return read(raw, clipped(raw.title))
  })
}

function listScreen(raw: Raw, reading: Reading): DrawnList {
  const sections = sectionsOf(raw.sections, reading, (section, title) => {
    const items = rowsOf(section.items, reading)
    return title ? { title, items } : { items }
  })
  const screen: DrawnList = { type: 'list', sections }
  putListParts(screen, raw, reading)
  return screen
}

function gridScreen(raw: Raw, reading: Reading): DrawnGrid {
  const sections = sectionsOf(raw.sections, reading, (section, title) => {
    const items = cardsOf(section.items, reading)
    return title ? { title, items } : { items }
  })
  const screen: DrawnGrid = { type: 'grid', sections }
  putListParts(screen, raw, reading)
  return screen
}

function treeScreen(raw: Raw, reading: Reading): DrawnTree {
  const screen: DrawnTree = { type: 'tree', nodes: nodesOf(raw.nodes, reading) }
  putSearchAndEmpty(screen, raw, reading)
  return screen
}

const detailScreen = (raw: Raw, reading: Reading): DrawnDetail => ({
  type: 'detail',
  children: blocksOf(raw.children, reading),
})

/** A form's fields, across its sections, never more than the cap. */
function fieldsOf(value: unknown, reading: Reading, seen: { count: number }): DrawnField[] {
  const fields = readEach(capped(value, CAPS.fields), FIELDS, reading)
  seen.count += fields.length
  if (seen.count > CAPS.fields) throw new TooLarge()
  return fields
}

function formScreen(raw: Raw, reading: Reading): DrawnForm | null {
  const submit = objectOf(raw.submit)
  const title = clipped(submit.title, 40)
  const command = clipped(submit.command, 40)
  if (!title || !command) return null
  const seen = { count: 0 }
  const sections = sectionsOf(raw.sections, reading, (section, heading) => {
    const part: DrawnForm['sections'][number] = { fields: fieldsOf(section.fields, reading, seen) }
    put(part, 'title', heading)
    put(part, 'footer', clipped(section.footer, 400))
    return part
  })
  const form: DrawnForm = { type: 'form', sections, submit: { title, command } }
  if (submit.input !== undefined) form.submit.input = submit.input
  return form
}

type KnownScreen = Exclude<DrawnScreen, { type: 'unknown' }>

const SCREENS: ReadonlyMap<string, (raw: Raw, reading: Reading) => KnownScreen | null> = new Map<
  string,
  (raw: Raw, reading: Reading) => KnownScreen | null
>([
  ['list', listScreen],
  ['grid', gridScreen],
  ['detail', detailScreen],
  ['form', formScreen],
  ['tree', treeScreen],
])

/** Reads with the caps on: a tree over one is not drawn. */
function guarded<Tree>(read: (reading: Reading) => Tree | null, assets?: readonly AssetSize[], nodes?: number): TreeRead<Tree> {
  try {
    const tree = read(newReading(assets, nodes))
    return tree === null ? { ok: false, reason: 'unreadable' } : { ok: true, tree }
  } catch (error) {
    if (error instanceof TooLarge) return { ok: false, reason: 'too-large' }
    throw error
  }
}

/**
 * A page, as an app reads what an extension's renderer answered: `ok` with
 * the tree it draws, or why it draws none (`too-large`: over one of
 * `UI_CAPS`; `unreadable`: not a screen). A node it does not know is kept as
 * `{ type: 'unknown' }`, drawn as "needs a newer app"; a part an extension
 * may not say is left out.
 * @param value - What the renderer answered.
 * @param assets - The package's images and their sizes, from the extension's
 * entry in the server's contributions list: with them, a sprite whose frames
 * do not fit its image is left out.
 * @example
 * ```ts
 * import { readScreen } from 'songstress/ui'
 *
 * const page = { type: 'list', sections: [{ items: [{ type: 'row', id: 'a', title: 'Blue in Green' }] }] }
 * const read = readScreen(page)
 * // Kept whole: every app draws this page as written.
 * console.log(read.ok && JSON.stringify(read.tree) === JSON.stringify(page))
 * ```
 */
export function readScreen(value: unknown, assets?: readonly AssetSize[]): TreeRead<DrawnScreen> {
  return guarded((reading) => {
    const raw = objectOf(value)
    const type = textOf(raw.type)
    if (!type) return null
    const read = SCREENS.get(type)
    return read ? read(raw, reading) : unknownNode(raw)
  }, assets)
}

/**
 * A panel, as an app reads what an extension's renderer answered; `tree` is
 * null when the panel has nothing to show here and is left out (nothing, or
 * nothing readable). Only a panel over one of `UI_CAPS` is refused.
 * @param value - What the renderer answered.
 * @param assets - The package's images and their sizes, as for `readScreen`.
 * @example
 * ```ts
 * import { readPanel } from 'songstress/ui'
 *
 * const read = readPanel({ children: [{ type: 'text', text: 'Played 12 times this week' }] })
 * console.log(read.ok ? read.tree?.children.length : read.reason) // 1
 * ```
 */
export function readPanel(value: unknown, assets?: readonly AssetSize[]): TreeRead<DrawnPanel | null> {
  return blocksRead(value, assets, CAPS.nodes)
}

/**
 * An overlay, as an app reads what its renderer answered: read as a panel is,
 * held to `UI_CAPS.overlayNodes` nodes. `tree` is null when it has nothing to
 * show now.
 * @param value - What the renderer answered.
 * @param assets - The package's images and their sizes, as for `readScreen`.
 * @example
 * ```ts
 * import { readOverlay } from 'songstress/ui'
 *
 * const read = readOverlay({ children: [{ type: 'text', text: 'Asleep' }] })
 * console.log(read.ok ? read.tree?.children.length : read.reason) // 1
 * ```
 */
export function readOverlay(value: unknown, assets?: readonly AssetSize[]): TreeRead<DrawnPanel | null> {
  return blocksRead(value, assets, CAPS.overlayNodes)
}

/** A panel's or an overlay's blocks, held to `nodes`. */
function blocksRead(value: unknown, assets: readonly AssetSize[] | undefined, nodes: number): TreeRead<DrawnPanel | null> {
  if (value === null || value === undefined) return { ok: true, tree: null }
  const read = guarded<DrawnPanel>((reading) => {
    const children = blocksOf(objectOf(value).children, reading)
    return children.length > 0 ? { children } : null
  }, assets, nodes)
  // Nothing readable in a panel is nothing to show, never an error on a
  // screen of Songstress's own.
  return read.ok || read.reason === 'too-large' ? read : { ok: true, tree: null }
}

/**
 * A status item, as an app reads what its renderer answered or code set;
 * null when it has nothing to say now (nothing, or neither words, an icon nor
 * a sprite). Its words are cut to `UI_CAPS.status` characters, its progress
 * held between 0 and 1; its sprite is read as a sprite block is.
 * @param value - What the renderer answered.
 * @param assets - The package's images and their sizes: with them, a sprite
 * whose frames do not fit its image is left out.
 * @example
 * ```ts
 * import { readStatus } from 'songstress/ui'
 *
 * console.log(readStatus({ text: 'Synced', icon: 'sync', progress: 1.5 })) // { text: 'Synced', icon: 'sync', progress: 1 }
 * ```
 */
export function readStatus(value: unknown, assets?: readonly AssetSize[]): DrawnStatus | null {
  const raw = objectOf(value)
  const status: DrawnStatus = {}
  put(status, 'text', clipped(raw.text, CAPS.status))
  put(status, 'icon', clipped(raw.icon, 40))
  if (raw.sprite !== undefined) put(status, 'sprite', spriteBlock(objectOf(raw.sprite), newReading(assets)) ?? undefined)
  if (!status.text && !status.icon && !status.sprite) return null
  put(status, 'tone', choice(raw.tone, TONES))
  put(status, 'tooltip', clipped(raw.tooltip))
  const progress = numberOf(raw.progress)
  if (progress !== null) status.progress = fraction(progress)
  put(status, 'busy', flag(raw.busy))
  put(status, 'action', handlerIn(raw.action, newReading()))
  return status
}

/**
 * What a tap does, as an app reads an action an extension handed it (a
 * command's outcome, a button's, a row's): null when it is no action an app
 * carries out. A question (a confirm, a pick, an input, a notice) may lead to
 * one more, and no further.
 * @param value - The action, as the extension wrote it.
 * @example
 * ```ts
 * import { readAction } from 'songstress/ui'
 *
 * console.log(readAction({ type: 'toast', message: 'Saved' })) // { type: 'toast', message: 'Saved' }
 * console.log(readAction({ type: 'teleport' })) // null
 * ```
 */
export function readAction(value: unknown): Action | null {
  return actionOf(value)
}
