// A page, a panel or a status item mounted as an app mounts it (design
// section 8): the target's renderer is invoked with a session, the trees it
// hands over (in its answers, and through the bridge's push, which the mock
// host routes here) are read as every app reads them, and a test presses,
// changes and submits what the tree holds by its name, as a person would.

import type { Action, ClientInfo, Disposable } from '../api/index'
import { MOUNT_PUSH, readUpdate, uiRuntimes, type CanvasFrame } from '../ui/protocol'
import type { CanvasPointer } from '../ui/components/types'
import { handledOf, withValue } from '../ui/actions'
import type { Handled } from '../ui/types'
import type { Side } from '../manifest/types.generated'
import { HOST_KEY } from '../host'
import { carrier, type Owed } from './acts'
import { goneSet, waitFor } from './until'
import { contextOf, crossed, DECLARED, MOUNTING_CLIENT, READERS, RENDERERS, toldOf, type Declared, type DeclaredItem, type Drawn, type One, type Rendered, type RenderContexts, type Telling } from './work'

/** A renderer as the host is handed it: a context, and a session or none. */
export type MountRenderer = (context: unknown, session?: unknown) => Promise<unknown>

/** A page, a panel, an overlay or a status item mounted on the mock host, held as an app holds it. */
export interface Mounted<Kind extends keyof Rendered = 'page'> {
  /** What Songstress draws now, read as every app reads it. Snapshot this.
   * For a page, a panel or an overlay it is the reader's answer:
   * `{ ok: true, tree }`, the screen, the panel or the overlay itself under
   * `tree` (`page.tree.tree.children`), or `{ ok: false, reason }` when an
   * app draws none. For a status item it is the item, or null. `drawn` is
   * the same for every kind. */
  readonly tree: Rendered[Kind]
  /** What Songstress draws now, the same for every kind (API 0.1.18): the
   * screen, the panel, the overlay or the status item itself
   * (`panel.drawn?.children`), or null when an app draws none of it (a tree
   * it refuses, a panel or an overlay with nothing to show, a status item
   * that says nothing). `tree` says why a page, a panel or an overlay is not
   * drawn.
   * @example
   * ```tsx
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('the overlay and the status item say the same', async () => {
   *   const host = createMockHost({ side: 'client' })
   *   await import(entry)
   *   const overlay = await host.mount('overlay', 'pet')
   *   const status = await host.mount('status', 'pet')
   *   expect(JSON.stringify(overlay.drawn)).toContain('Reyna')
   *   expect(status.drawn?.text).toContain('Reyna')
   *   host.remove()
   * })
   * ```
   */
  readonly drawn: Drawn[Kind]
  /** How many trees the target has handed over. */
  readonly renders: number
  /** Why the last render failed; undefined when it did not. */
  readonly error: Error | undefined
  /**
   * Tells `changed` each time what the test holds of the target changes, as
   * an app's mounted session tells the place that shows it (API 0.1.18): a
   * tree it handed over (`tree`, `drawn` and `renders` read it), or why one
   * failed (`error`). A change the target makes later, a state set once a
   * promise of its own resolved, say, reaches the test on this word: wait
   * for it with no clock of the test's, never by reading the tree again and
   * again. A client target's changes come at the app's own pace (one flush
   * of its trees every 33 ms at most), so under fake timers advance them.
   * Told at once, as the change is taken; `dispose()` stops it.
   * @param changed - Called after each change, with nothing: read the target.
   * @example
   * ```tsx
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('the panel shows the lyrics once they came', async () => {
   *   const host = createMockHost({ side: 'client' })
   *   await import(entry)
   *   const panel = await host.mount('panel', 'lyrics')
   *   const shows = (text: string) => JSON.stringify(panel.drawn).includes(text)
   *   await new Promise<void>((resolve) => {
   *     const listening = panel.subscribe(() => {
   *       if (!shows('First line')) return
   *       listening.dispose()
   *       resolve()
   *     })
   *   })
   *   expect(shows('First line')).toBe(true)
   *   host.remove()
   * })
   * ```
   */
  subscribe(changed: () => void): Disposable
  /**
   * Resolves once `seen` holds of the target (API 0.1.18): at once when it
   * holds now, else at the first change after which it does, on
   * `subscribe`'s word. Nothing waits on a clock: a change the code makes
   * later is waited for exactly as long as the code takes, and one that
   * never comes leaves the test to its own timeout. Rejects with what `seen`
   * throws, or when the target is unmounted first.
   * @param seen - Asked of the target now and after each change.
   * @example
   * ```tsx
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('the panel shows the lyrics once they came', async () => {
   *   const host = createMockHost({ side: 'client' })
   *   await import(entry)
   *   const panel = await host.mount('panel', 'lyrics')
   *   await panel.until(({ drawn }) => JSON.stringify(drawn).includes('First line'))
   *   expect(panel.renders).toBeGreaterThan(1)
   *   host.remove()
   * })
   * ```
   */
  until(seen: (target: Mounted<Kind>) => boolean): Promise<void>
  /**
   * Presses what `target` names (by its key, its id, its label or its title,
   * the first that names one thing): a button, an icon button, a row, a card,
   * a tree's node, a menu entry, a tab, a table's row; of a status item, the
   * item itself, by its text, as an app's pill is pressed (API 0.1.18; it
   * has nothing to press without an action). Resolves, once its
   * function has settled and what it rendered has been read, to the action the
   * app would carry out next: the handler's own when it is an action, what its
   * function answered when it is a function. A `confirmed` question is
   * answered yes. The mock app has then carried out what an app carries out
   * of it with no person and no device (API 0.1.17): a `play` or a `queue`
   * action on the mock's player, telling the code the hooks an app tells
   * then (`onTrackChange`, `onPlay`, `onQueueChange`), a `navigate` in
   * `host.navigated`, a `refresh` rendered again, a `confirm`'s action. The
   * rest (`invoke`, `openUrl`, `copy`, `share`, `toast`, `notify`, `pick`,
   * `input`, `upload`) is handed back only. The command one names is told
   * the app the target is held in. Once the test runs it (`host.run`,
   * `host.upload`), and the command its answer leads to (a pick's or an
   * input's, a yes's), a server's target renders again, once, as an app draws
   * it again when all of it has ended, unless one answered a navigate (API
   * 0.1.17); mounted with a `client` that leaves out `capabilities.redraws`
   * (an app older than 0.1.17), only when one answered a `refresh`.
   * Pressing a control client code hears is a person's press, as in the
   * apps. It resolves once what the handler set off has shown: a stored
   * store's write answered by the mock, and what that answer drew
   * (`useConfirmed` turning false offline, say).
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
   * What is typed into a field is what its `submit` sends (API 0.1.18),
   * unless a function of its `onChange` left another, as in an app.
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
   * Submits a text field or a search field with what it holds: what
   * `change` typed into it, else what the tree says.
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

/** The controls whose changes an app paces (a text field's letters, a slider's moves): what they run draws nothing
 * after it, as the control holds the person's value. */
const PACED: ReadonlySet<string> = new Set(['text-field', 'search-field', 'slider'])

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/** The objects a list prop of a node holds. */
const objectsOf = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(isRecord) : [])

/** A text field's or a search field's submit. */
function submitParts(node: Record<string, unknown>): Part[] {
  const field = node.type === 'text-field' || node.type === 'search-field'
  return field && node.onSubmit ? [{ node, kind: String(node.type), handler: node.onSubmit, payload: (typed) => typed ?? node.value }] : []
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
  /** The id the entry registered it under (`ui.refresh` names it). */
  readonly name: string
  /** The mock host in place when it was mounted: the one whose `ui.refresh` reaches it. */
  readonly host: object | undefined
  readonly render: MountRenderer
  context: RenderContexts[Kind]
  /** A server's target: one pass each render, never mounted. */
  readonly once: boolean
  /** One the entry registered (`host.mount`), not a component a test mounted itself: what switching it off takes. */
  readonly entry: boolean
  /** Unmounted: a render owed it is let go. */
  ended: boolean
  /** Being rendered now: a `ui.refresh` of it asked from that render is that render. */
  drawing: boolean
  read: Rendered[Kind]
  n: number
  renders: number
  seq: number
  error: Error | undefined
  /** What the person typed into each field, by its name (`keepTyped`): what its submit hands over. */
  readonly typed: Map<string, unknown>
  /** Told each change of what the test holds (`subscribe`). */
  readonly listeners: Set<() => void>
  /** Told once it is unmounted (`until`). */
  readonly ending: ReturnType<typeof goneSet>
}

/** The mounts a push reaches, by mount id. */
const LIVE = new Map<string, Holder<keyof Rendered>>()
/** Every target a test holds until it unmounts it, the server's too: what a `ui.refresh` reaches. */
const SHOWN = new Set<Holder<keyof Rendered>>()
let count = 0

/** Why a target of an extension switched off shows nothing (`Mounted.error`). */
const OFF = 'Its extension is switched off: Songstress shows none of it.'

/** Lets a target go: nothing reaches it again, and each `until` on it is refused. */
function letGo(holder: Holder<keyof Rendered>): void {
  holder.ended = true
  SHOWN.delete(holder)
  LIVE.delete(holder.id)
  holder.ending.went()
  holder.listeners.clear()
}

/** Every target of `host`'s entry a test holds (`host.mount`), taken down as the apps take down what an extension
 * switched off contributed (host.disable): it shows nothing, its `error` says why, each listener is told, and it is
 * let go. Its code is told nothing, as code that stopped hears nothing: no unmount reaches it. */
export function switchedOff(host: object): void {
  for (const holder of [...SHOWN]) {
    if (holder.host !== host || !holder.entry) continue
    holder.read = READERS[holder.kind](null)
    holder.error = new Error(OFF)
    for (const changed of [...holder.listeners]) changed()
    letGo(holder)
  }
}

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

/** What the person typed, once the target rendered again: a field with no `onChange` holds it as long as it is drawn,
 * as the apps' own does; for one with an action there the tree says now. */
function keepTyped(holder: Holder<keyof Rendered>): void {
  const holding = new Set(partsIn(drawn(holder.read), 'change').flatMap((part) => (part.handler ? [] : [nameOf(part)])))
  for (const name of [...holder.typed.keys()]) if (!holding.has(name)) holder.typed.delete(name)
}

/** An answer or a push of the target's, taken into what the test holds; each listener told when it changed. One let
 * go takes nothing: a render on its way when its extension was switched off shows nothing of the stopped code. */
function take(holder: Holder<keyof Rendered>, value: unknown): void {
  if (holder.ended || !taken(holder, value)) return
  keepTyped(holder)
  for (const changed of [...holder.listeners]) changed()
}

/** Takes an answer or a push into the holder: whether what it holds changed. */
function taken(holder: Holder<keyof Rendered>, value: unknown): boolean {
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
  } else return false
  return true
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

/** The kinds a `ui.refresh` names a target by. */
const REFRESHED = ['page', 'panel', 'status', 'overlay'] as const

/** `ui.refresh` in the mock app (SPEC.md section 10, Live): each target of `host`'s that `target` names, showing for
 * `member` (every one, for client code's own app), renders again, as each app the member has open renders it again;
 * none showing, nothing. */
export async function refreshShown(host: object, target: unknown, member: string | undefined): Promise<void> {
  if (!isRecord(target)) return
  const kind = REFRESHED.find((name) => typeof target[name] === 'string')
  if (!kind) return
  for (const holder of [...SHOWN]) {
    if (holder.ended || holder.drawing || holder.host !== host || holder.kind !== kind || holder.name !== target[kind]) continue
    if (member === undefined || (holder.context as { userId?: unknown }).userId === member) await renderAgain(holder)
  }
}

/** Renders again: one pass on a server, a new context of the mount on a client. One let go is rendered no more. */
async function renderAgain(holder: Holder<keyof Rendered>): Promise<void> {
  if (holder.ended) return
  holder.drawing = true
  try {
    take(holder, await holder.render(holder.context, holder.once ? undefined : { mount: holder.id, op: holder.n === 0 ? 'mount' : 'context' }))
  } catch (error) {
    if (!holder.ended) holder.error = error instanceof Error ? error : new Error(String(error))
  } finally {
    holder.drawing = false
  }
  flushAll()
  await settled()
}

/** What a part does when it is used: its function run (a person's press, as the apps count one, when `pressed`), or
 * its action handed back (with the value joined in). */
async function fire(holder: Holder<keyof Rendered>, handler: unknown, payload: unknown, valued: boolean, pressed = true): Promise<Action | undefined> {
  const handled: Handled | null = handledOf(handler)
  if (!handled) return undefined
  if ('$handler' in handled) {
    if (pressed) carrier()?.press()
    holder.seq += 1
    const answer = readUpdate(await holder.render(null, { mount: holder.id, op: 'event', handler: handled.$handler, payload, seq: holder.seq }))
    // What the use set off (a stored store's send and its answer, say) shows before the use resolves.
    await settledMounts()
    return answer.kind === 'handled' ? (answer.action ?? undefined) : undefined
  }
  if (handled.type === 'confirm' && !isAction(handled.action)) return fire(holder, handled.action, payload, valued, pressed)
  return valued ? withValue(handled as Action, payload) : (handled as Action)
}

/** What a server's target is owed once the commands a use of it led to have run (acts.ts), as the app it is held in
 * owes it: a render at the end in an app that says `redraws` (API 0.1.17), one on a `refresh` answer in an older
 * one; nothing after a paced change (a text field's letters, a slider's moves), nor for client code's target. */
function owedTo(holder: Holder<keyof Rendered>, client: ClientInfo | undefined, paced: boolean): Owed {
  if (!holder.once || paced) return 'nothing'
  return client?.capabilities.redraws === true ? 'end' : 'refresh'
}

/** What the mock app carries out of what a use gave back (acts.ts), and what the target drew after it. */
async function carried(holder: Holder<keyof Rendered>, action: Action | undefined, paced = false): Promise<Action | undefined> {
  if (action === undefined) return undefined
  const client = (holder.context as { client?: ClientInfo }).client
  const refresh = () => (holder.ended ? Promise.resolve() : renderAgain(holder))
  await carrier()?.carry(action, { refresh, client, owed: owedTo(holder, client, paced) })
  flushAll()
  await settled()
  return action
}

const isAction = (handled: Handled): handled is Action => !('$handler' in handled) && (handled.type !== 'confirm' || isAction(handled.action))

/** A status item's one part: the item, which an app's pill runs when pressed (packages/app's drawn/StatusItems.tsx),
 * named by its text. Nothing to press when it has no action. */
function statusParts(item: unknown, how: Use): Part[] {
  if (how !== 'press' || !isRecord(item) || item.action === undefined) return []
  return [{ node: { ...item, label: item.text }, kind: 'status item', handler: item.action }]
}

/** The part `target` names, ready to use: refused when it is disabled, or the value is not its kind. */
function ready(holder: Holder<keyof Rendered>, target: string | undefined, how: Use, value?: unknown): Part {
  const tree = drawn(holder.read)
  const part = named(holder.kind === 'status' ? statusParts(tree, how) : partsIn(tree, how), target, how)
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
  /** One the entry registered (`host.mount`). */
  entry?: boolean
  ended?: () => void
  /** The context as the renderer is told it, each time (the mock host's toldOf); left out, as it is given. */
  told?: (context: RenderContexts[Kind]) => RenderContexts[Kind]
}): Promise<Mounted<Kind>> {
  const told = options.told ?? ((context: RenderContexts[Kind]) => context)
  count += 1
  const holder: Holder<Kind> = {
    kind: options.kind,
    id: `${options.kind}:${options.name}#${count}`,
    name: options.name,
    host: (globalThis as { [HOST_KEY]?: object })[HOST_KEY],
    render: options.render,
    context: told(options.context),
    once: options.once,
    entry: options.entry === true,
    ended: false,
    drawing: false,
    read: READERS[options.kind](null),
    n: 0,
    renders: 0,
    seq: 0,
    error: undefined,
    typed: new Map(),
    listeners: new Set(),
    ending: goneSet(),
  }
  const held = holder as unknown as Holder<keyof Rendered>
  if (!holder.once) LIVE.set(holder.id, held)
  SHOWN.add(held)
  await renderAgain(held)
  const mounted: Mounted<Kind> = {
    get tree() {
      return holder.read
    },
    get drawn() {
      return drawn(holder.read) as Drawn[Kind]
    },
    get renders() {
      return holder.renders
    },
    get error() {
      return holder.error
    },
    subscribe(changed) {
      const listener = () => changed()
      holder.listeners.add(listener)
      return { dispose: () => void holder.listeners.delete(listener) }
    },
    until(seen) {
      const what = `until: the ${holder.kind} "${holder.name}" was unmounted before what it waited for showed.`
      return waitFor(() => seen(mounted), { subscribe: mounted.subscribe, gone: holder.ending.gone }, what)
    },
    async press(target) {
      const part = ready(held, target, 'press')
      return carried(held, await fire(held, part.handler, part.payload?.(undefined) ?? null, false))
    },
    async change(target, value) {
      const part = ready(held, target, 'change', value)
      // A function told of it has the last word, by the tree it leaves: nothing is held then.
      if (!isRecord(part.handler) || !('$handler' in part.handler)) held.typed.set(nameOf(part), value)
      return carried(held, await fire(held, part.handler, part.payload ? part.payload(value) : value, true), PACED.has(part.kind))
    },
    async submit(target) {
      const part = ready(held, target, 'submit')
      return carried(held, await fire(held, part.handler, part.payload?.(held.typed.get(nameOf(part))), true))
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
      // Of a pointer, only a press down is a person's press.
      await carried(held, await fire(held, canvas.node.onPointer, { x: 0, y: 0, buttons, pointer: 'mouse', ...pointer }, false, pointer.kind === 'down'))
    },
    async rerender(context) {
      holder.context = told({ ...holder.context, ...context })
      await renderAgain(held)
    },
    async unmount() {
      holder.ended = true
      SHOWN.delete(held)
      try {
        // One switched off is let go already: its code, stopped, hears no unmount.
        if (!holder.once && LIVE.delete(holder.id)) await holder.render(null, { mount: holder.id, op: 'unmount' })
      } finally {
        flushAll()
        await settled()
        letGo(held)
        options.ended?.()
      }
    },
  }
  return mounted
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
  return mountWith({ kind, name: id, render, context: contextOf(kind, MOUNTING_CLIENT, context, item?.size), once, told, entry: true })
}
