// A page, a panel or a status item mounted as an app mounts it (design
// section 8): the target's renderer is invoked with a session, the trees it
// hands over (in its answers, and through the bridge's push, which the mock
// host routes here) are read as every app reads them, and a test presses,
// changes and submits what the tree holds by its name, as a person would.

import type { Action } from '../api/index'
import { MOUNT_PUSH, readUpdate, uiRuntimes, type CanvasFrame } from '../ui/protocol'
import type { CanvasPointer } from '../ui/components/types'
import { handledOf, withValue } from '../ui/actions'
import type { Handled } from '../ui/types'
import type { Side } from '../manifest/types.generated'
import { contextOf, crossed, DECLARED, MOUNTING_CLIENT, READERS, RENDERERS, toldOf, type Declared, type DeclaredItem, type One, type Rendered, type RenderContexts, type Telling } from './work'

/** A renderer as the host is handed it: a context, and a session or none. */
export type MountRenderer = (context: unknown, session?: unknown) => Promise<unknown>

/** A page, a panel or a status item mounted on the mock host, held as an app holds it. */
export interface Mounted<Kind extends keyof Rendered = 'page'> {
  /** What Songstress draws now, read as every app reads it. Snapshot this.
   * For a page or a panel it is the reader's answer: `{ ok: true, tree }`,
   * the screen or the panel itself under `tree` (`page.tree.tree.children`),
   * or `{ ok: false, reason }` when an app draws none. For a status item it
   * is the item, or null. */
  readonly tree: Rendered[Kind]
  /** How many trees the target has handed over. */
  readonly renders: number
  /** Why the last render failed; undefined when it did not. */
  readonly error: Error | undefined
  /**
   * Presses what `target` names (by its key, its id, its label or its title,
   * the first that names one thing): a button, an icon button, a row, a card,
   * a tree's node, a menu entry, a tab, a table's row. Resolves, once its
   * function has settled and what it rendered has been read, to the action the
   * app would carry out next: the handler's own when it is an action, what its
   * function answered when it is a function. A `confirmed` question is
   * answered yes.
   * @param target - What to press.
   * @example
   * ```tsx
   * import { mount } from 'songstress/testing'
   * import { Button } from 'songstress/ui'
   *
   * const page = await mount(<Button title="Refresh" onPress={{ type: 'refresh' }} />)
   * console.log(await page.press('Refresh')) // { type: 'refresh' }
   * await page.unmount()
   * ```
   */
  press(target: string): Promise<Action | undefined>
  /**
   * Sets a control's value as a person would: a switch, a checkbox, a
   * slider, a select, a segmented control, a text field, a search field, a
   * date picker; `true` or `false` opens or closes a collapsible or a tree's
   * node. A value of another kind than the control's is refused. An action
   * comes back with the value joined in, as the app runs it on the server.
   * @param target - The control, by its key, its id, its label or its title.
   * @param value - Its new value.
   * @example
   * ```tsx
   * import { mount } from 'songstress/testing'
   * import { Switch } from 'songstress/ui'
   *
   * const page = await mount(<Switch label="Loud" value={false} onChange={{ type: 'invoke', command: 'set', input: { key: 'loud' } }} />)
   * console.log(await page.change('Loud', true)) // the invoke, with input.value true
   * await page.unmount()
   * ```
   */
  change(target: string, value: string | number | boolean): Promise<Action | undefined>
  /**
   * Submits a text field or a search field with what it holds.
   * @param target - The field; left out when the tree holds one.
   * @example
   * ```tsx
   * import { mount } from 'songstress/testing'
   * import { SearchField } from 'songstress/ui'
   *
   * const page = await mount(<SearchField value="blue" onSubmit={{ type: 'invoke', command: 'search' }} />)
   * console.log(await page.submit()) // { type: 'invoke', command: 'search', input: { value: 'blue' } }
   * await page.unmount()
   * ```
   */
  submit(target?: string): Promise<Action | undefined>
  /**
   * Calls a canvas's `draw` once, with a context of the test's own: a test
   * has no canvas, so it hands in whatever stands for one (a recorder of the
   * calls `draw` makes, say). `frame` is laid over the canvas's own size, at
   * one pixel a point, at time 0.
   * @param target - The canvas, by its key or its description.
   * @param context - What `draw` is handed as its context.
   * @param frame - Laid over the frame `draw` is handed.
   * @example
   * ```tsx
   * import { mount } from 'songstress/testing'
   * import { Canvas } from 'songstress/ui'
   *
   * const drawn: string[] = []
   * const page = await mount(<Canvas height={100} description="A dot" draw={(context) => void context} />)
   * page.draw('A dot', { fillRect: () => drawn.push('rect') })
   * await page.unmount()
   * ```
   */
  draw(target: string, context: unknown, frame?: Partial<CanvasFrame>): void
  /**
   * Tells a canvas's `onPointer` of the pointer, as the app does when the
   * person points at it: `x` and `y` from its top left in points, left out
   * 0; `buttons` left out 1 while it is down or moves, else 0; `pointer`
   * left out a mouse. Resolves once the function has settled and what it
   * rendered has been read (an app carries out no action a pointer's
   * function answers).
   * @param target - The canvas, by its key or its description.
   * @param pointer - What happened, and where.
   * @example
   * ```tsx
   * import { mount } from 'songstress/testing'
   * import { Canvas, Text, useState } from 'songstress/ui'
   *
   * function Pad() {
   *   const [at, setAt] = useState('nowhere')
   *   return [<Text>{at}</Text>, <Canvas height={100} description="A pad" draw={() => undefined} onPointer={({ x, y }) => setAt(`${x},${y}`)} />]
   * }
   * const page = await mount(<Pad />)
   * await page.pointer('A pad', { kind: 'down', x: 12, y: 30 })
   * console.log(JSON.stringify(page.tree).includes('12,30')) // true
   * await page.unmount()
   * ```
   */
  pointer(target: string, pointer: Partial<CanvasPointer> & Pick<CanvasPointer, 'kind'>): Promise<void>
  /**
   * Renders again as the app does when what the screen shows changes
   * (another search, another song), or with nothing, as a `refresh` does.
   * @param context - Laid over the context it was mounted with.
   * @example
   * ```tsx
   * import { mount } from 'songstress/testing'
   * import { Text } from 'songstress/ui'
   *
   * const page = await mount(() => <Text>{new Date().toISOString()}</Text>)
   * await page.rerender()
   * console.log(page.renders) // 2
   * await page.unmount()
   * ```
   */
  rerender(context?: Partial<RenderContexts[Kind]>): Promise<void>
  /**
   * Takes it down: every effect is cleaned up.
   * @example
   * ```tsx
   * import { mount } from 'songstress/testing'
   * import { Text } from 'songstress/ui'
   *
   * const page = await mount(<Text>here</Text>)
   * await page.unmount()
   * ```
   */
  unmount(): Promise<void>
}

/** One thing of the tree a test can use, and how. */
interface Part {
  readonly node: Record<string, unknown>
  /** What it is, in the words of an error. */
  readonly kind: string
  readonly handler?: unknown
  readonly payload?: (value: unknown) => unknown
  /** The kind of value it takes, for a change. */
  readonly value?: 'boolean' | 'number' | 'string'
}

type Use = 'press' | 'change' | 'submit' | 'draw' | 'point at'

const PRESSED = new Set(['button', 'icon-button', 'row', 'card', 'node'])
const VALUES: Readonly<Record<string, 'boolean' | 'number' | 'string'>> = {
  switch: 'boolean',
  checkbox: 'boolean',
  collapsible: 'boolean',
  slider: 'number',
  select: 'string',
  segmented: 'string',
  'text-field': 'string',
  'search-field': 'string',
  'date-picker': 'string',
}

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/** The objects a list prop of a node holds. */
const objectsOf = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(isRecord) : [])

/** A text field's or a search field's submit. */
function submitParts(node: Record<string, unknown>): Part[] {
  const field = node.type === 'text-field' || node.type === 'search-field'
  return field && node.onSubmit ? [{ node, kind: String(node.type), handler: node.onSubmit, payload: () => node.value }] : []
}

/** A control's change; a tree's node opens and closes through its tree's `onExpand`. */
function changeParts(node: Record<string, unknown>, expand: unknown): Part[] {
  if (node.type === 'node' && expand) return [{ node, kind: 'tree node', handler: expand, payload: (open) => ({ id: node.id, open }), value: 'boolean' }]
  const value = typeof node.type === 'string' ? VALUES[node.type] : undefined
  return value ? [{ node, kind: String(node.type), handler: node.onChange, value }] : []
}

/** What a press reaches of a node: itself, its tabs or its table's rows, its menu's entries, its button. */
function pressParts(node: Record<string, unknown>): Part[] {
  const type = String(node.type)
  const parts: Part[] = PRESSED.has(type) ? [{ node, kind: type, handler: node.action }] : []
  if (type === 'tabs') parts.push(...objectsOf(node.tabs).map((tab): Part => ({ node: tab, kind: 'tab', handler: node.onSelect, payload: () => tab.id })))
  if (type === 'table') parts.push(...objectsOf(node.rows).map((row): Part => ({ node: row, kind: 'table row', handler: row.action })))
  const entries = [...objectsOf(node.menu), ...(type === 'menu' ? objectsOf(node.items) : [])]
  parts.push(...entries.map((entry): Part => ({ node: entry, kind: 'menu entry', handler: entry.action })))
  if (isRecord(node.button)) parts.push({ node: node.button, kind: `${type}'s button`, handler: node.button.action })
  return parts
}

/** The parts of a node that a press, a change or a submit reaches. */
function partsOf(node: Record<string, unknown>, how: Use, expand: unknown): Part[] {
  if (how === 'submit') return submitParts(node)
  if (how === 'change') return changeParts(node, expand)
  return pressParts(node)
}

/** Every canvas of a tree, by its draw. */
function canvasesIn(tree: unknown, found: Part[] = []): Part[] {
  if (Array.isArray(tree)) for (const item of tree) canvasesIn(item, found)
  else if (isRecord(tree)) {
    if (tree.type === 'canvas' && isRecord(tree.draw)) found.push({ node: tree, kind: 'canvas', handler: tree.draw })
    for (const value of Object.values(tree)) canvasesIn(value, found)
  }
  return found
}

/** Every part of a tree a `use` reaches. */
function partsIn(tree: unknown, how: Use, expand: unknown = undefined, found: Part[] = []): Part[] {
  if (Array.isArray(tree)) {
    for (const item of tree) partsIn(item, how, expand, found)
    return found
  }
  if (!isRecord(tree)) return found
  // A search field left with Songstress's own label is named by it, as the app says it.
  const named = tree.type === 'search-field' && tree.label === undefined ? { ...tree, label: 'Search' } : tree
  found.push(...partsOf(named, how, expand))
  const within = tree.type === 'tree' ? tree.onExpand : tree.type === 'node' ? expand : undefined
  for (const [key, value] of Object.entries(tree)) if (key !== 'button') partsIn(value, how, within, found)
  return found
}

const NAMES = ['key', 'id', 'label', 'title']

const nameOf = (part: Part) => `${part.kind} "${String([...NAMES, 'description'].map((name) => part.node[name]).find((value) => typeof value === 'string') ?? '?')}"`

/** The one part `target` names: by its key, else its id, its label, its title. */
function named(parts: Part[], target: string | undefined, how: Use, names: readonly string[] = NAMES): Part {
  if (target === undefined) {
    if (parts.length === 1 && parts[0]) return parts[0]
    throw new Error(`Name what to ${how}: the tree holds ${parts.length === 0 ? 'nothing to ' + how : parts.map(nameOf).join(', ')}.`)
  }
  for (const name of names) {
    const found = parts.filter((part) => part.node[name] === target)
    if (found.length === 1 && found[0]) return found[0]
    if (found.length > 1) throw new Error(`"${target}" is the ${name} of ${found.length} parts of the tree (${found.map(nameOf).join(', ')}): name one by its key.`)
  }
  throw new Error(`Nothing in the tree to ${how} is "${target}". It holds: ${parts.map(nameOf).join(', ') || 'nothing to ' + how}.`)
}

/** What a test calls a mount with. */
interface Holder<Kind extends keyof Rendered> {
  readonly kind: Kind
  readonly id: string
  readonly render: MountRenderer
  context: RenderContexts[Kind]
  /** A server's target: one pass each render, never mounted. */
  readonly once: boolean
  read: Rendered[Kind]
  n: number
  renders: number
  seq: number
  error: Error | undefined
}

/** The mounts a push reaches, by mount id. */
const LIVE = new Map<string, Holder<keyof Rendered>>()
let count = 0

/** What a tree read holds to search: the screen, the panel, the status item. */
function drawn(read: unknown): unknown {
  if (isRecord(read) && 'ok' in read) return read.ok ? read.tree : null
  return read
}

/** Draws a canvas in the copy of the runtime that holds its mount: every other holds no canvas of it. What the
 * draw itself throws reaches the test. */
function drawIn(mount: string, canvas: number, context: unknown, frame: CanvasFrame): void {
  const copies = uiRuntimes()
  if (copies.length === 0) throw new Error('No component runtime is loaded: nothing here drew a component.')
  if (!copies.some((ui) => ui.draw(mount, canvas, context, frame))) throw new Error(`${mount} holds no canvas whose draw is ${canvas}`)
}

/** Renders what is waiting now in every copy of the runtime (a test that resets its modules holds two), as each
 * one's timer would. */
const flushAll = () => {
  for (const ui of uiRuntimes()) ui.flush()
}

/** An answer or a push of the target's, taken into what the test holds. */
function take(holder: Holder<keyof Rendered>, value: unknown): void {
  const update = readUpdate(value)
  if (update.kind === 'plain') {
    holder.read = READERS[holder.kind](crossed(value ?? null))
    holder.renders += 1
    holder.error = undefined
  } else if (update.kind === 'render' && update.n > holder.n) {
    holder.n = update.n
    holder.read = READERS[holder.kind](JSON.parse(update.tree))
    holder.renders += 1
    holder.error = undefined
  } else if (update.kind === 'error') {
    holder.error = new Error(update.error.message)
  } else if (update.kind === 'refused') {
    holder.error = new Error(`the target handed over what no app reads (${update.reason})`)
  }
}

/** A push through the bridge, from the mock host: to the mount it names. */
export function routePush(member: string, args: readonly unknown[]): boolean {
  if (member !== MOUNT_PUSH) return false
  const update = readUpdate(args[0])
  const holder = 'mount' in update && update.mount ? LIVE.get(update.mount) : undefined
  if (holder) take(holder, args[0])
  return true
}

/** Lets what a handler or a flush set in motion settle. */
async function settled(): Promise<void> {
  for (let turn = 0; turn < 5; turn++) await Promise.resolve()
}

/** Lets a change heard from the host reach every mounted surface: its reads
 * answered (the mock host answers at once, a few turns each) and what they
 * set rendered and read. */
export async function settledMounts(): Promise<void> {
  for (let round = 0; round < 4; round++) {
    for (let turn = 0; turn < 20; turn++) await Promise.resolve()
    flushAll()
  }
  await settled()
}

/** Renders again: one pass on a server, a new context of the mount on a client. */
async function renderAgain(holder: Holder<keyof Rendered>): Promise<void> {
  try {
    take(holder, await holder.render(holder.context, holder.once ? undefined : { mount: holder.id, op: holder.n === 0 ? 'mount' : 'context' }))
  } catch (error) {
    holder.error = error instanceof Error ? error : new Error(String(error))
  }
  flushAll()
  await settled()
}

/** What a part does when it is used: its function run, or its action handed back (with the value joined in). */
async function fire(holder: Holder<keyof Rendered>, handler: unknown, payload: unknown, valued: boolean): Promise<Action | undefined> {
  const handled: Handled | null = handledOf(handler)
  if (!handled) return undefined
  if ('$handler' in handled) {
    holder.seq += 1
    const answer = readUpdate(await holder.render(null, { mount: holder.id, op: 'event', handler: handled.$handler, payload, seq: holder.seq }))
    flushAll()
    await settled()
    return answer.kind === 'handled' ? (answer.action ?? undefined) : undefined
  }
  if (handled.type === 'confirm' && !isAction(handled.action)) return fire(holder, handled.action, payload, valued)
  return valued ? withValue(handled as Action, payload) : (handled as Action)
}

const isAction = (handled: Handled): handled is Action => !('$handler' in handled) && (handled.type !== 'confirm' || isAction(handled.action))

/** The part `target` names, ready to use: refused when it is disabled, or the value is not its kind. */
function ready(holder: Holder<keyof Rendered>, target: string | undefined, how: Use, value?: unknown): Part {
  const part = named(partsIn(drawn(holder.read), how), target, how)
  if (part.node.disabled === true) throw new Error(`${nameOf(part)} is disabled: a person could not ${how} it.`)
  if (how === 'change' && typeof value !== part.value) throw new Error(`${nameOf(part)} takes a ${part.value}, not ${JSON.stringify(value)}.`)
  return part
}

/** Mounts a target's renderer as an app does, and answers what a test holds of it. */
export async function mountWith<Kind extends keyof Rendered>(options: {
  kind: Kind
  name: string
  render: MountRenderer
  context: RenderContexts[Kind]
  once: boolean
  ended?: () => void
  /** The context as the renderer is told it, each time (the mock host's toldOf); left out, as it is given. */
  told?: (context: RenderContexts[Kind]) => RenderContexts[Kind]
}): Promise<Mounted<Kind>> {
  const told = options.told ?? ((context: RenderContexts[Kind]) => context)
  count += 1
  const holder: Holder<Kind> = {
    kind: options.kind,
    id: `${options.kind}:${options.name}#${count}`,
    render: options.render,
    context: told(options.context),
    once: options.once,
    read: READERS[options.kind](null),
    n: 0,
    renders: 0,
    seq: 0,
    error: undefined,
  }
  const held = holder as unknown as Holder<keyof Rendered>
  if (!holder.once) LIVE.set(holder.id, held)
  await renderAgain(held)
  return {
    get tree() {
      return holder.read
    },
    get renders() {
      return holder.renders
    },
    get error() {
      return holder.error
    },
    async press(target) {
      const part = ready(held, target, 'press')
      return fire(held, part.handler, part.payload?.(undefined) ?? null, false)
    },
    async change(target, value) {
      const part = ready(held, target, 'change', value)
      return fire(held, part.handler, part.payload ? part.payload(value) : value, true)
    },
    async submit(target) {
      const part = ready(held, target, 'submit')
      return fire(held, part.handler, part.payload?.(undefined), true)
    },
    draw(target, context, frame) {
      const canvas = named(canvasesIn(drawn(holder.read)), target, 'draw', ['key', 'description'])
      const id = (canvas.node.draw as { $handler: number }).$handler
      drawIn(holder.id, id, context, { width: (canvas.node.width as number | undefined) ?? 320, height: canvas.node.height as number, pixelRatio: 1, time: 0, ...frame })
    },
    async pointer(target, pointer) {
      const canvas = named(canvasesIn(drawn(holder.read)), target, 'point at', ['key', 'description'])
      if (!isRecord(canvas.node.onPointer)) throw new Error(`${nameOf(canvas)} has no onPointer: a person's press falls to what is under it.`)
      const buttons = pointer.kind === 'down' || pointer.kind === 'move' ? 1 : 0
      await fire(held, canvas.node.onPointer, { x: 0, y: 0, buttons, pointer: 'mouse', ...pointer }, false)
    },
    async rerender(context) {
      holder.context = told({ ...holder.context, ...context })
      await renderAgain(held)
    },
    async unmount() {
      try {
        if (!holder.once && LIVE.delete(holder.id)) await holder.render(null, { mount: holder.id, op: 'unmount' })
      } finally {
        flushAll()
        await settled()
        options.ended?.()
      }
    },
  }
}

/** `host.mount`: a target the entry registered, mounted as an app that shows
 * it would; a server's target (the mock host stands in for the server, or the
 * manifest says `render: "server"`) is rendered in one pass each time. An id
 * the manifest does not declare, or the entry did not register, rejects. */
export async function mountRegistered<Kind extends keyof Rendered>(
  one: One,
  declared: Declared,
  side: Side,
  kind: Kind,
  id: string,
  context: Partial<RenderContexts[Kind]> = {},
  telling?: Telling,
): Promise<Mounted<Kind>> {
  const item = declared(DECLARED[kind], id) as DeclaredItem
  const render = one(RENDERERS[kind], id) as MountRenderer
  const once = side === 'server' || item?.render === 'server'
  const told = telling && ((given: RenderContexts[Kind]) => toldOf(kind, given, item?.location, telling))
  return mountWith({ kind, name: id, render, context: contextOf(kind, MOUNTING_CLIENT, context, item?.size), once, told })
}
