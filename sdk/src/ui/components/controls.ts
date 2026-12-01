import type { Action, ConfirmAction } from '../../api/ui'
import { component, host, own, slot } from '../runtime/element'
import type {
  ButtonProps,
  CheckboxProps,
  DatePickerProps,
  Handler,
  HandlerFunction,
  IconButtonProps,
  MenuOptionProps,
  MenuProps,
  SearchFieldProps,
  SegmentedProps,
  SelectProps,
  SliderProps,
  SwitchProps,
  TextInputProps,
} from './types'

// The control components (design 2.1 and section 3). A handler prop is an
// action, or in client code a function, which the runtime hands the app as
// `{ $handler: n }` and calls when the person uses the control.

/**
 * A button: a `button` node, `onPress` its `action`.
 * @example
 * ```tsx
 * import { Button, Text, useState } from 'songstress/ui'
 *
 * function Counter() {
 *   const [count, setCount] = useState(0)
 *   return (
 *     <>
 *       <Text>{`Pressed ${count} times`}</Text>
 *       <Button title="Add one" icon="add" emphasis="primary" onPress={() => setCount((was) => was + 1)} />
 *     </>
 *   )
 * }
 * ```
 */
export const Button = component<ButtonProps>((props) => host('button', { ...own(props, 'onPress'), action: props.onPress }))

/**
 * A button that shows an icon alone: an `icon-button` node, `onPress` its
 * `action`.
 * @example
 * ```tsx
 * import { IconButton } from 'songstress/ui'
 *
 * const reload = <IconButton icon="refresh" label="Look again" onPress={{ type: 'refresh' }} />
 * ```
 */
export const IconButton = component<IconButtonProps>((props) => host('icon-button', { ...own(props, 'onPress'), action: props.onPress }))

/**
 * A button that opens a menu: a `menu` node, its entries its `MenuOption`
 * children.
 * @example
 * ```tsx
 * import { Menu, MenuOption } from 'songstress/ui'
 *
 * const more = (
 *   <Menu title="More" icon="settings">
 *     <MenuOption title="Look again" icon="refresh" onSelect={{ type: 'refresh' }} />
 *     <MenuOption title="Say hello" onSelect={() => ({ type: 'toast', message: 'Hello' })} />
 *   </Menu>
 * )
 * ```
 */
export const Menu = component<MenuProps>((props) => host('menu', own(props), slot('items', props.children ?? [])))

/**
 * A menu item: one entry of a `Menu`, or of a `ListItem`'s, a
 * `TreeItem`'s or a `MediaCard`'s menu. `onSelect` is what choosing it does.
 * @example
 * ```tsx
 * import { confirmed, Menu, MenuOption } from 'songstress/ui'
 *
 * const more = (
 *   <Menu title="More">
 *     <MenuOption title="Forget every play" icon="trash" destructive onSelect={confirmed({ title: 'Forget every play?' }, { type: 'invoke', command: 'forget' })} />
 *   </Menu>
 * )
 * ```
 */
export const MenuOption = component<MenuOptionProps>((props) => host('$', { ...own(props, 'onSelect'), action: props.onSelect }))

/**
 * On or off, as a switch: a `switch` node, told a boolean.
 * @example
 * ```tsx
 * import { Switch, useState } from 'songstress/ui'
 *
 * function Loud() {
 *   const [loud, setLoud] = useState(false)
 *   return <Switch label="Loud" help="Plays the next song louder." value={loud} onChange={setLoud} />
 * }
 * ```
 */
export const Switch = component<SwitchProps>((props) => host('switch', own(props)))

/**
 * On or off, as a checkbox: a `checkbox` node, told a boolean.
 * @example
 * ```tsx
 * import { Checkbox, useState } from 'songstress/ui'
 *
 * function Intros() {
 *   const [skip, setSkip] = useState(true)
 *   return <Checkbox label="Skip intros" value={skip} onChange={setSkip} />
 * }
 * ```
 */
export const Checkbox = component<CheckboxProps>((props) => host('checkbox', own(props)))

/**
 * A number in a range: a `slider` node, told a number.
 * @example
 * ```tsx
 * import { Slider, useState } from 'songstress/ui'
 *
 * function Fade() {
 *   const [seconds, setSeconds] = useState(4)
 *   return <Slider label="Fade" value={seconds} minimum={0} maximum={12} step={1} onChange={setSeconds} />
 * }
 * ```
 */
export const Slider = component<SliderProps>((props) => host('slider', own(props)))

/**
 * One of a list, in a menu: a `select` node, told the option's `value`.
 * @example
 * ```tsx
 * import { Select, useState } from 'songstress/ui'
 *
 * const ORDERS = [
 *   { value: 'recent', title: 'Most recent' },
 *   { value: 'plays', title: 'Most played' },
 * ]
 *
 * function Order() {
 *   const [order, setOrder] = useState('recent')
 *   return <Select label="Sort by" options={ORDERS} value={order} onChange={setOrder} />
 * }
 * ```
 */
export const Select = component<SelectProps>((props) => host('select', own(props)))

/**
 * One of a few, side by side: a `segmented` node, told the option's
 * `value`.
 * @example
 * ```tsx
 * import { Segmented, useState } from 'songstress/ui'
 *
 * function Span() {
 *   const [span, setSpan] = useState('week')
 *   return (
 *     <Segmented
 *       label="Over"
 *       options={[{ value: 'week', title: 'Week' }, { value: 'year', title: 'Year' }]}
 *       value={span}
 *       onChange={setSpan}
 *     />
 *   )
 * }
 * ```
 */
export const Segmented = component<SegmentedProps>((props) => host('segmented', own(props)))

/**
 * A line of text, or several: a `text-field` node, told what it holds.
 * @example
 * ```tsx
 * import { TextInput, useState } from 'songstress/ui'
 *
 * function MixName() {
 *   const [name, setName] = useState('')
 *   return (
 *     <TextInput
 *       label="Name"
 *       placeholder="A name for the mix"
 *       value={name}
 *       onChange={setName}
 *       onSubmit={(value) => ({ type: 'toast', message: `Saved ${value}` })}
 *     />
 *   )
 * }
 * ```
 */
export const TextInput = component<TextInputProps>((props) => host('text-field', own(props)))

/**
 * The app's search field: a `search-field` node, told what it holds.
 * @example
 * ```tsx
 * import { SearchField, useState } from 'songstress/ui'
 *
 * function Find() {
 *   const [term, setTerm] = useState('')
 *   return <SearchField placeholder="Search your plays" value={term} onChange={setTerm} />
 * }
 * ```
 */
export const SearchField = component<SearchFieldProps>((props) => host('search-field', own(props)))

/**
 * A day: a `date-picker` node, told the day as YYYY-MM-DD.
 * @example
 * ```tsx
 * import { DatePicker, useState } from 'songstress/ui'
 *
 * function Since() {
 *   const [since, setSince] = useState('2026-11-01')
 *   return <DatePicker label="Since" value={since} maximum="2026-12-31" onChange={setSince} />
 * }
 * ```
 */
export const DatePicker = component<DatePickerProps>((props) => host('date-picker', own(props)))

/**
 * Asks first, then calls `then`, a function of client code, when the person
 * agrees: a `confirm` action around a handler of its own.
 * @param question - What is asked: its `title`, a `message`, the word on the
 * button that agrees (`confirm`), and whether yes is `destructive`.
 * @param then - What runs on yes.
 * @example
 * ```tsx
 * import { Button, confirmed, useState } from 'songstress/ui'
 *
 * function Reset() {
 *   const [count, setCount] = useState(3)
 *   return <Button title={`Start again from ${count}`} onPress={confirmed({ title: 'Start again from 0?' }, () => setCount(0))} />
 * }
 * ```
 */
export function confirmed<Payload = void>(
  question: { title: string; message?: string; confirm?: string; destructive?: boolean },
  then: HandlerFunction<Payload>,
): Handler<Payload>
/**
 * Asks first, then does `then`, an action, when the person agrees: a
 * `ConfirmAction`, itself an action, so it is a handler in a server file
 * (`songstress/ui/server`) too.
 * @param question - What is asked: its `title`, a `message`, the word on the
 * button that agrees (`confirm`), and whether yes is `destructive`.
 * @param then - What happens on yes.
 * @example
 * ```ts
 * import { confirmed } from 'songstress/ui'
 *
 * // A button's onPress: asks, then runs the extension's command on yes.
 * const forget = confirmed({ title: 'Forget every play?', confirm: 'Forget', destructive: true }, { type: 'invoke', command: 'forget' })
 * ```
 */
export function confirmed(question: { title: string; message?: string; confirm?: string; destructive?: boolean }, then: Action): ConfirmAction
/**
 * Asks first, then runs `then` when the person agrees: a handler that is an
 * action or a function of client code.
 * @param question - What is asked.
 * @param then - What runs on yes.
 * @example
 * ```ts
 * import { confirmed, type Handler } from 'songstress/ui'
 *
 * // A handler handed in, whichever it is, asked about first.
 * const asked = (then: Handler<boolean>) => confirmed({ title: 'Change it?' }, then)
 * ```
 */
export function confirmed<Payload = void>(
  question: { title: string; message?: string; confirm?: string; destructive?: boolean },
  then: Handler<Payload>,
): Handler<Payload>
export function confirmed<Payload = void>(question: object, then: Handler<Payload>): Handler<Payload> {
  return { type: 'confirm', ...question, action: then } as unknown as Handler<Payload>
}
