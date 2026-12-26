import { SongstressError, type JsonValue } from '../api/common'
import { mergePatch } from '../mergePatch'
import { sandbox } from '../ui/runtime/globals'

// The mock app's copy of the member's stored state on the device (API 0.1.18), as an app keeps it (SPEC.md section
// 10, "Stored state works offline"; the apps' offline keeper): for each key its code read or wrote here, what the
// server last answered of it, and the changes made while the server could not be reached, in order. `offline()`
// takes the server away; `reconnect()` sends what waits, key by key, and tells the code each key once its changes
// went, as the app does. Nothing here waits on a clock.

/** A call the mock's server answers (the mock host's own answer, or the test's): its value, or a promise of it. */
type Serve = (member: string, args: readonly unknown[]) => unknown

/** A change made on the device: the write as the code made it, its id with it. */
interface Waiting {
  readonly call: 'storage.patch' | 'storage.set' | 'storage.delete'
  readonly args: readonly unknown[]
}

/** One key's copy: what the server last answered of it here (none: only changes made away), and what waits. */
interface Copy {
  server?: { value?: JsonValue; revision: number }
  waiting: Waiting[]
}

/** What the code is told of a key once what waited for it went: the server's order of it, none when one was dropped. */
interface Told {
  key: string
  revision?: number
}

/** The calls of the code's stored state the app answers itself while it cannot reach the server. */
const KEPT: ReadonlySet<string> = new Set(['storage.get', 'storage.read', 'storage.patch', 'storage.set', 'storage.delete', 'storage.keys'])
/** The codes of a call the server ran and refused: never applied, so a change refused so is dropped. */
const REFUSALS: ReadonlySet<unknown> = new Set(['invalid', 'limit-exceeded', 'permission-denied', 'not-available'])

const codeOf = (error: unknown): unknown => (error as { code?: unknown } | null)?.code
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))
const thenable = (value: unknown): value is PromiseLike<unknown> => typeof (value as { then?: unknown } | null)?.then === 'function'

/** Whether a write's options name something (the apps' offline/keeper.ts withOptions): a set's options that name
 * nothing (`{}`, `{ ifRevision: undefined }`) are none, as the server takes them; any other write's are something. */
function namesSomething(call: Waiting['call'], options: unknown): boolean {
  if (options === null || options === undefined) return false
  if (call !== 'storage.set' || typeof options !== 'object' || Array.isArray(options)) return true
  return Object.entries(options).some(([name, value]) => name !== 'ifRevision' || (value !== undefined && value !== null))
}

/** What a change makes of a value. */
function applied(value: JsonValue | undefined, change: Waiting): JsonValue | undefined {
  if (change.call === 'storage.delete') return undefined
  if (change.call === 'storage.set') return change.args[1] as JsonValue
  return mergePatch(value, change.args[1] as JsonValue)
}

/** What the server holds after it answered a call, as the key's copy keeps it. */
function heldAfter(call: string, args: readonly unknown[], answer: unknown, was: Copy['server']): Copy['server'] {
  if (call === 'storage.get') return { value: answer as JsonValue | undefined, revision: 0 }
  const said = answer as { value?: JsonValue; revision?: unknown; written?: boolean; repeated?: boolean } | null | undefined
  const revision = typeof said?.revision === 'number' ? said.revision : (was?.revision ?? 0)
  if (call === 'storage.read' || call === 'storage.patch' || said?.repeated === true || said?.written === false) return { value: said?.value, revision }
  if (call === 'storage.delete') return { revision }
  return { value: args[1] as JsonValue, revision }
}

/** The mock app's device: its copies, and whether it reaches the server. */
export interface Device {
  /** Whether `member` is a call of the stored state the app answers itself while away. */
  keeps(member: string): boolean
  /** Answers one of those: the server's answer as it is (kept in the key's copy) while the app reaches the server and
   * nothing of the key waits; else the copy's, or a refusal thrown. */
  answer(member: string, args: readonly unknown[]): unknown
  /** The server can no longer be reached. */
  offline(): void
  /** Whether the server cannot be reached now. */
  away(): boolean
  /** The server can be reached again: `back` is awaited once when it could not be before, then what waits is sent,
   * key by key in the order each first waited, and `tell` is awaited for each key once its changes went. */
  reconnect(tell: (change: Told) => Promise<void>, back?: () => Promise<void>): Promise<void>
}

export function createDevice(serve: Serve): Device {
  const copies = new Map<string, Copy>()
  /** The keys whose changes wait, in the order each first waited. */
  const order = new Set<string>()
  let away = false
  const copyOf = (key: string): Copy => {
    let copy = copies.get(key)
    if (!copy) copies.set(key, (copy = { waiting: [] }))
    return copy
  }
  const shown = (copy: Copy): JsonValue | undefined => copy.waiting.reduce(applied, copy.server?.value)

  /** A read answered from the copy: what shows at the server's last revision, unconfirmed while changes wait. */
  const fromCopy = (key: string, call: string): unknown => {
    const copy = copies.get(key)
    if (!copy || (!copy.server && copy.waiting.length === 0)) {
      throw new SongstressError('failed', `the app cannot reach the server, and keeps nothing of "${key}" on this device: its code never read or wrote it here`)
    }
    const value = shown(copy)
    if (call === 'storage.get') return value
    return { ...(value === undefined ? {} : { value }), revision: copy.server?.revision ?? 0, ...(copy.waiting.length ? { confirmed: false } : {}) }
  }

  /** A write kept on the device, to go when the server can be reached: answered with what then shows, unconfirmed. A
   * write whose options name something (a set's `ifRevision`, anything else) needs the server; a set's that name
   * nothing (`{}`) are none, as the app's keeper and the server take them (API 0.1.18). */
  const kept = (key: string, call: Waiting['call'], args: readonly unknown[]): unknown => {
    if (namesSomething(call, args[2])) {
      throw new SongstressError('not-available', 'a write that carries options (ifRevision, or any options object) needs the server: the app cannot reach it, or changes made on this device wait for it')
    }
    const copy = copyOf(key)
    if (copy.waiting.length === 0) order.add(key)
    copy.waiting.push({ call, args: [...args] })
    const revision = copy.server?.revision ?? 0
    const value = shown(copy)
    if (call === 'storage.patch') return { value, revision, confirmed: false }
    // What became of a delete is for a stored store to read, which sends it with an id.
    if (call === 'storage.delete' && !args[3]) return undefined
    return { written: true, revision, ...(call === 'storage.set' ? { value } : {}), confirmed: false }
  }

  /** The server's answer to a call of a key, as it is, noted in the key's copy once it comes. */
  const noted = (key: string, member: string, args: readonly unknown[]): unknown => {
    const answer = serve(member, args)
    const note = (value: unknown) => void (copyOf(key).server = heldAfter(member, args, value, copies.get(key)?.server))
    if (thenable(answer)) answer.then(note, () => undefined)
    else note(answer)
    return answer
  }

  /** storage.keys: the server's, with the keys whose changes wait here, less those a waiting change deletes. */
  const listing = async (args: readonly unknown[]): Promise<string[]> => {
    const keys = new Set(((await serve('storage.keys', args)) ?? []) as string[])
    const prefix = typeof args[0] === 'string' ? args[0] : ''
    for (const key of order) {
      if (!key.startsWith(prefix)) continue
      if (shown(copies.get(key)!) === undefined) keys.delete(key)
      else keys.add(key)
    }
    return [...keys].sort()
  }

  /** Sends one change; a patch a server before 0.1.16 does not take goes as the whole value it makes of what is kept.
   * Answers the call made and the server's answer. */
  const sent = async (change: Waiting): Promise<[string, readonly unknown[], unknown]> => {
    try {
      return [change.call, change.args, await serve(change.call, change.args)]
    } catch (error) {
      if (change.call !== 'storage.patch' || codeOf(error) !== 'not-available') throw error
      const [key, patch, , id] = change.args
      const whole = mergePatch((await serve('storage.get', [key])) as JsonValue | undefined, patch as JsonValue)
      const args = [key, whole, undefined, id]
      return ['storage.set', args, await serve('storage.set', args)]
    }
  }

  /** Sends one key's waiting changes in order. One the server refused is dropped and said; one it failed for another
   * reason waits, the key's later ones behind it, for the next reconnect. What the code is told then: the key at the
   * server's order once all went, with none when one was dropped (its stores read again); nothing while one waits. */
  const sendKey = async (key: string): Promise<Told | null> => {
    const copy = copyOf(key)
    let dropped = false
    while (copy.waiting.length) {
      try {
        const [call, args, answer] = await sent(copy.waiting[0]!)
        copy.server = heldAfter(call, args, answer, copy.server)
      } catch (error) {
        if (!REFUSALS.has(codeOf(error))) return dropped ? { key } : null
        sandbox.console.warn(`storage: a change to "${key}" made on this device was refused by the server and is dropped: ${messageOf(error)}`)
        dropped = true
      }
      copy.waiting.shift()
    }
    order.delete(key)
    return dropped || !copy.server?.revision ? { key } : { key, revision: copy.server.revision }
  }

  return {
    keeps: (member) => KEPT.has(member),
    answer(member, args) {
      if (member === 'storage.keys') {
        if (away) throw new SongstressError('failed', 'storage.keys needs the server, which the app cannot reach: a list cannot say it is unconfirmed')
        return order.size ? listing(args) : serve(member, args)
      }
      const key = args[0]
      if (typeof key !== 'string' || key === '') return serve(member, args)
      if (!away && !order.has(key)) return noted(key, member, args)
      return member === 'storage.read' || member === 'storage.get' ? fromCopy(key, member) : kept(key, member as Waiting['call'], args)
    },
    offline() {
      away = true
    },
    away: () => away,
    async reconnect(tell, back) {
      const was = away
      away = false
      if (was) await back?.()
      for (const key of [...order]) {
        const told = await sendKey(key)
        if (told) await tell(told)
      }
    },
  }
}
