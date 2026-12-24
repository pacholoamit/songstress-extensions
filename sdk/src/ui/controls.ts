import type { PlayButtonBlock } from '../api/index'
import { objectOf, textOf } from './json'
import { handlerIn, playableOf } from './actions'
import { UI_CAPS as CAPS } from './caps'
import { capped, choice, clipped, flag, put, putDays, rangeOf, whole, type BlockEntries, type Reading } from './read'
import { EMPHASES } from './tokens'
import type {
  DrawnCheckbox,
  DrawnDatePicker,
  DrawnIconButton,
  DrawnSearchField,
  DrawnSegmented,
  DrawnSelect,
  DrawnSlider,
  DrawnSwitch,
  DrawnTextField,
  Handled,
} from './types'

/**
 * The readers of the controls of vocabulary 3 (a switch, a checkbox, a
 * slider, a select, a segmented control, a text field, a search field, a
 * date picker), the button that shows an icon alone, and the app's own Play
 * button. A control's handlers are read last, once the parts it needs are
 * there, so a control left out never counts a handler.
 */

type Raw = Record<string, unknown>

/** What every labelled control has. */
interface Base {
  label: string
  help?: string
  disabled?: boolean
}

/** A control's label, help and state; null without a label. */
function baseOf(raw: Raw, help = true): Base | null {
  const label = clipped(raw.label)
  if (!label) return null
  const base: Base = { label }
  if (help) put(base, 'help', clipped(raw.help, 400))
  put(base, 'disabled', flag(raw.disabled))
  return base
}

/** Sets what a control tells, read last. */
function told<Node extends { onChange?: Handled }>(node: Node, raw: Raw, reading: Reading): Node {
  put(node, 'onChange', handlerIn(raw.onChange, reading))
  return node
}

/** What a switch and a checkbox share: a label, and on or off. */
function toggleOf(raw: Raw, reading: Reading): (Base & { value: boolean; onChange?: Handled }) | null {
  const base = baseOf(raw)
  const value = flag(raw.value)
  if (!base || value === undefined) return null
  const toggle: Base & { value: boolean; onChange?: Handled } = { ...base, value }
  return told(toggle, raw, reading)
}

/** A switch, read as a block or as a row's trailing part. */
export function switchBlock(raw: Raw, reading: Reading): DrawnSwitch | null {
  const toggle = toggleOf(raw, reading)
  return toggle && { type: 'switch', ...toggle }
}

function checkbox(raw: Raw, reading: Reading): DrawnCheckbox | null {
  const toggle = toggleOf(raw, reading)
  return toggle && { type: 'checkbox', ...toggle }
}

function slider(raw: Raw, reading: Reading): DrawnSlider | null {
  const base = baseOf(raw)
  const range = rangeOf(raw)
  if (!base || !range || range.value === undefined) return null
  const block: DrawnSlider = { type: 'slider', ...base, value: range.value, minimum: range.minimum, maximum: range.maximum }
  put(block, 'step', range.step)
  return told(block, raw, reading)
}

/** A control's choices, each a value and a title; one that repeats an
 * earlier one's value or title is left out when `unique`. */
function optionsOf(value: unknown, max: number, titleLength: number, unique: boolean): { value: string; title: string }[] {
  const options: { value: string; title: string }[] = []
  for (const item of capped(value, max)) {
    const raw = objectOf(item)
    const option = { value: clipped(raw.value), title: clipped(raw.title, titleLength) }
    if (!option.value || !option.title) continue
    if (unique && options.some((kept) => kept.value === option.value || kept.title === option.title)) continue
    options.push(option)
  }
  return options
}

function select(raw: Raw, reading: Reading): DrawnSelect | null {
  const base = baseOf(raw)
  const options = optionsOf(raw.options, CAPS.options, CAPS.title, false)
  if (!base || options.length === 0) return null
  const block: DrawnSelect = { type: 'select', ...base, options }
  const value = textOf(raw.value)
  if (options.some((option) => option.value === value)) block.value = value
  put(block, 'placeholder', clipped(raw.placeholder))
  return told(block, raw, reading)
}

function segmented(raw: Raw, reading: Reading): DrawnSegmented | null {
  const base = baseOf(raw, false)
  const options = optionsOf(raw.options, CAPS.segments, 40, true)
  const value = textOf(raw.value)
  if (!base || options.length < 2 || !options.some((option) => option.value === value)) return null
  return told<DrawnSegmented>({ type: 'segmented', ...base, options, value }, raw, reading)
}

function textField(raw: Raw, reading: Reading): DrawnTextField | null {
  const base = baseOf(raw)
  if (!base || typeof raw.value !== 'string') return null
  const block: DrawnTextField = { type: 'text-field', ...base, value: clipped(raw.value, CAPS.text) }
  put(block, 'placeholder', clipped(raw.placeholder))
  put(block, 'multiline', flag(raw.multiline))
  put(block, 'maxLength', whole(raw.maxLength, 1, CAPS.text))
  told(block, raw, reading)
  put(block, 'onSubmit', handlerIn(raw.onSubmit, reading))
  return block
}

function searchField(raw: Raw, reading: Reading): DrawnSearchField | null {
  if (typeof raw.value !== 'string') return null
  const block: DrawnSearchField = { type: 'search-field', value: clipped(raw.value, 200) }
  put(block, 'label', clipped(raw.label))
  put(block, 'placeholder', clipped(raw.placeholder))
  told(block, raw, reading)
  put(block, 'onSubmit', handlerIn(raw.onSubmit, reading))
  return block
}

function datePicker(raw: Raw, reading: Reading): DrawnDatePicker | null {
  const base = baseOf(raw)
  if (!base) return null
  const block: DrawnDatePicker = { type: 'date-picker', ...base }
  putDays(block, raw)
  return told(block, raw, reading)
}

export function iconButton(raw: Raw, reading: Reading): DrawnIconButton | null {
  const icon = clipped(raw.icon, 40)
  const label = clipped(raw.label)
  if (!icon || !label) return null
  const action = handlerIn(raw.action, reading)
  if (!action) return null
  const block: DrawnIconButton = { type: 'icon-button', icon, label, action }
  put(block, 'emphasis', choice(raw.emphasis, EMPHASES))
  put(block, 'disabled', flag(raw.disabled))
  put(block, 'busy', flag(raw.busy))
  return block
}

function playButton(raw: Raw): PlayButtonBlock | null {
  const what = playableOf(raw.what)
  if (!what) return null
  const block: PlayButtonBlock = { type: 'play-button', what }
  put(block, 'title', clipped(raw.title, 40))
  return block
}

/** The readers of the controls, by node type. */
export const CONTROLS: BlockEntries = [
  ['switch', switchBlock],
  ['checkbox', checkbox],
  ['slider', slider],
  ['select', select],
  ['segmented', segmented],
  ['text-field', textField],
  ['search-field', searchField],
  ['date-picker', datePicker],
  ['icon-button', iconButton],
  ['play-button', playButton],
]
