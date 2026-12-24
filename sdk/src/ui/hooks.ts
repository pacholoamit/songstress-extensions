import type { JsonValue } from '../api/common'
import type { SettingValue } from '../api/data'
import type { PlayerState } from '../api/hooks'
import { callHost } from './runtime/bridge'
import { options, hooks as preact } from './runtime/preact'
import { useHydrated, useStore, valueStore, type StoredStore } from './stores'

// The hooks of songstress/ui: Preact's six, under the SDK's own types, and
// Songstress's own written on them (design 4.11). An effect runs after the
// tree of the render that scheduled it has been handed to the app, so what
// it changes is always in a later tree; in one pass (the server) no effect
// ever runs, and every hook holds its first value.

// A hook runs only while this copy of Preact renders a component. Preact asks
// `options._hook` before each hook with the component it renders now, null
// when it renders none; preact/debug refuses a hook there, and so does this,
// saying why: called outside a component, or by a component another copy of
// songstress/ui renders, which only a test that resets its modules
// (vi.resetModules) and imports its entry again holds.
const askedBefore = options.__h
options.__h = (component, index, type) => {
  if (!component) {
    throw new Error(
      'A hook of songstress/ui ran outside a component this copy of songstress/ui renders: call it in a component’s body. In a test, vi.resetModules makes a second copy, and each renders only its own components: mount what the entry registered (host.mount), not an element of the test’s own around one of the entry’s components.',
    )
  }
  askedBefore?.(component, index, type)
}

/**
 * State of a component, kept between its renders: a change renders it again.
 * @param initial - Its first value, or a function that makes it.
 * @example
 * ```tsx
 * import { Button, Text, Stack, useState } from 'songstress/ui'
 *
 * export function Counter() {
 *   const [count, setCount] = useState(0)
 *   return (
 *     <Stack>
 *       <Text>{`Pressed ${count} times`}</Text>
 *       <Button title="Add" onPress={() => setCount((was) => was + 1)} />
 *     </Stack>
 *   )
 * }
 * ```
 */
export function useState<State>(initial: State | (() => State)): [State, (next: State | ((was: State) => State)) => void] {
  return preact.useState(initial)
}

/**
 * State changed by a reducer: the next state from the state and a change.
 * @param reducer - What each change makes of the state.
 * @param initial - The first state.
 * @example
 * ```tsx
 * import { Button, Text, Stack, useReducer } from 'songstress/ui'
 *
 * type Change = 'more' | 'reset'
 * const count = (state: number, change: Change) => (change === 'more' ? state + 1 : 0)
 *
 * export function Tally() {
 *   const [state, change] = useReducer(count, 0)
 *   return (
 *     <Stack>
 *       <Text>{String(state)}</Text>
 *       <Button title="More" onPress={() => change('more')} />
 *       <Button title="Reset" emphasis="quiet" onPress={() => change('reset')} />
 *     </Stack>
 *   )
 * }
 * ```
 */
export function useReducer<State, Change>(reducer: (state: State, change: Change) => State, initial: State): [State, (change: Change) => void] {
  return preact.useReducer(reducer, initial)
}

/**
 * Work done after the tree is handed over: a timer, a listener. The function
 * it answers cleans up, before the effect runs again (when a dep changes)
 * and when the component goes. It never runs in one pass.
 * @param effect - The work; it may answer its clean-up.
 * @param deps - What it depends on: it runs again when one changes. Left out, after every render.
 * @example
 * ```tsx
 * import { Text, useEffect, useState } from 'songstress/ui'
 *
 * export function Clock() {
 *   const [now, setNow] = useState(() => new Date())
 *   useEffect(() => {
 *     const timer = setInterval(() => setNow(new Date()), 1000)
 *     return () => clearInterval(timer)
 *   }, [])
 *   return <Text>{now.toISOString().slice(11, 19)}</Text>
 * }
 * ```
 */
export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void {
  preact.useEffect(effect, deps)
}

/**
 * A value worked out again only when one of its deps changes.
 * @param make - Works the value out.
 * @param deps - What it depends on.
 * @example
 * ```tsx
 * import { Text, useMemo } from 'songstress/ui'
 *
 * export function Total({ minutes }: { minutes: number[] }) {
 *   const total = useMemo(() => minutes.reduce((sum, each) => sum + each, 0), [minutes])
 *   return <Text>{`${total} minutes in all`}</Text>
 * }
 * ```
 */
export function useMemo<Value>(make: () => Value, deps: readonly unknown[]): Value {
  return preact.useMemo(make, deps)
}

/**
 * One object kept for the component's life: changing `current` renders
 * nothing.
 * @param initial - Its first `current`.
 * @example
 * ```tsx
 * import { Button, useRef } from 'songstress/ui'
 *
 * export function Presses() {
 *   const presses = useRef(0)
 *   return <Button title="Press" onPress={() => void (presses.current += 1)} />
 * }
 * ```
 */
export function useRef<Value>(initial: Value): { current: Value } {
  return preact.useRef(initial)
}

/**
 * The same function while its deps hold, for a component that compares it.
 * @param fn - The function.
 * @param deps - What it depends on.
 * @example
 * ```tsx
 * import { Switch, useCallback, useState } from 'songstress/ui'
 *
 * export function Loud() {
 *   const [loud, setLoud] = useState(false)
 *   const toggle = useCallback((on: boolean) => setLoud(on), [])
 *   return <Switch label="Loud" value={loud} onChange={toggle} />
 * }
 * ```
 */
export function useCallback<Fn extends (...args: never[]) => unknown>(fn: Fn, deps: readonly unknown[]): Fn {
  return preact.useCallback(fn, deps)
}

/** What `useAsync` holds. */
export interface AsyncState<Data> {
  /** What the function answered last, for these deps; undefined before. */
  data: Data | undefined
  /** What it threw or rejected with, if it did. */
  error: unknown
  /** It is on its way. */
  loading: boolean
  /**
   * Asks again, for the same deps: what a "Try again" does.
   * @example
   * ```tsx
   * import { Button, Text, useAsync } from 'songstress/ui'
   * import { songstress } from 'songstress/client'
   *
   * export function Plays() {
   *   const plays = useAsync(() => songstress.storage.get<number>('plays'), [])
   *   if (plays.error) return <Button title="Try again" onPress={() => plays.reload()} />
   *   return <Text>{`${plays.data ?? 0} plays`}</Text>
   * }
   * ```
   */
  reload: () => void
}

/**
 * What an async function answered for these deps: `loading` until it does,
 * then `data` (or `error`). An answer for deps that have since changed, or
 * that comes once the component is gone, is ignored. In one pass it holds
 * `loading: true`: a server renderer awaits what it needs before it answers.
 * @param load - Asks for the data.
 * @param deps - What it depends on: it asks again when one changes.
 * @example
 * ```tsx
 * import { Skeleton, Text, useAsync } from 'songstress/ui'
 * import { songstress } from 'songstress/client'
 *
 * export function Synced() {
 *   const at = useAsync(() => songstress.storage.get<string>('synced-at'), [])
 *   if (at.loading) return <Skeleton />
 *   return <Text>{at.data ? `Synced ${at.data}` : 'Not synced yet'}</Text>
 * }
 * ```
 */
export function useAsync<Data>(load: () => Promise<Data>, deps: readonly unknown[]): AsyncState<Data> {
  const [state, setState] = preact.useState<Omit<AsyncState<Data>, 'reload'>>({ data: undefined, error: undefined, loading: true })
  const [round, setRound] = preact.useState(0)
  const asked = preact.useRef(round)
  preact.useEffect(() => {
    let current = true
    // Asked again for the same deps, it keeps what it has while it asks; new deps start afresh.
    const again = asked.current !== round
    asked.current = round
    setState((was) => {
      if (again) return was.loading ? was : { ...was, loading: true }
      return was.loading && was.data === undefined && was.error === undefined ? was : { data: undefined, error: undefined, loading: true }
    })
    new Promise<Data>((resolve) => resolve(load())).then(
      (data) => current && setState({ data, error: undefined, loading: false }),
      (error: unknown) => current && setState({ data: undefined, error, loading: false }),
    )
    return () => {
      current = false
    }
    // The deps are the caller's, and `round` asks again.
  }, [...deps, round])
  const reload = preact.useCallback(() => setRound((was) => was + 1), [])
  return { ...state, reload }
}

/** Hands `listener` to a registering member of the host; answers what lets
 * it go, even before the host has answered. */
function listen(member: string, listener: (...args: never[]) => unknown): () => void {
  let held: { dispose(): void } | undefined
  let gone = false
  callHost(member, [listener]).then(
    (answer) => {
      held = answer as { dispose(): void } | undefined
      if (gone) held?.dispose()
    },
    () => undefined,
  )
  return () => {
    gone = true
    held?.dispose()
  }
}

/** The hooks that hand over the player's state last. */
const PLAYER_HOOKS = ['onPlay', 'onPause', 'onTrackChange', 'onSeek', 'onProgress'] as const

/**
 * This device's player, kept current: what `player.getState` answers, then
 * the state each player hook hands over. Undefined until it is known, and
 * always for an extension without the `listening.read` permission. A hook
 * the manifest does not list under `hooks.client` is never delivered: list
 * `onPlay`, `onPause`, `onTrackChange`, `onSeek`, `onProgress` and
 * `onVolumeChange` as the component needs them.
 * @example
 * ```tsx
 * import { Text, usePlayer } from 'songstress/ui'
 *
 * // The manifest asks for listening.read and lists onTrackChange under hooks.client.
 * export function NowPlaying() {
 *   const player = usePlayer()
 *   return <Text>{player?.song ? `Playing ${player.song.title}` : 'Nothing playing'}</Text>
 * }
 * ```
 */
export function usePlayer(): PlayerState | undefined {
  const [state, setState] = preact.useState<PlayerState | undefined>(undefined)
  preact.useEffect(() => {
    let current = true
    // A hook heard before the first state came is newer than it.
    callHost('player.getState', []).then(
      (answer) => current && setState((was) => was ?? (answer as PlayerState | undefined)),
      () => undefined,
    )
    const stops = PLAYER_HOOKS.map((hook) => listen(`hooks.${hook}`, (...args: unknown[]) => current && setState(args[args.length - 1] as PlayerState)))
    stops.push(listen('hooks.onVolumeChange', (volume: number) => current && setState((was) => was && { ...was, volume })))
    return () => {
      current = false
      for (const stop of stops) stop()
    }
  }, [])
  return state
}

/**
 * One of the extension's settings, kept current: undefined until it is read,
 * then its value, and each change to it after.
 * @param key - The setting's key, as the manifest declares it.
 * @example
 * ```tsx
 * import { Text, useSetting } from 'songstress/ui'
 *
 * export function Greeting() {
 *   const name = useSetting<string>('name')
 *   return <Text>{`Hello, ${name ?? 'you'}`}</Text>
 * }
 * ```
 */
export function useSetting<Value extends SettingValue = SettingValue>(key: string): Value | undefined {
  const [value, setValue] = preact.useState<Value | undefined>(undefined)
  preact.useEffect(() => {
    let current = true
    let changed = false
    callHost('settings.get', [key]).then(
      (answer) => current && !changed && setValue(answer as Value | undefined),
      () => undefined,
    )
    const stop = listen('settings.onChange', (change: { key: string; value?: SettingValue }) => {
      if (!current || change.key !== key) return
      changed = true
      setValue(change.value as Value | undefined)
    })
    return () => {
      current = false
      stop()
    }
  }, [key])
  return value
}

/**
 * State kept in the extension's store (JSON), under `key`, for the member: `initial`
 * until it is read (`loading` says when) and while nothing is kept, the stored value
 * after. `set` shows the new value at once and writes it; a write made while it is
 * read wins over what is read; one that fails is logged. It is live: every component
 * of the extension that reads the key agrees at once, and a change made elsewhere (the
 * member's other apps, the extension's server code with `storage.set(key, value, { userId })`)
 * reaches it on a host that announces one (API 0.1.16); an older host has it read again
 * each time a component shows it. It is one `createStoredStore` of the value, for a value
 * of its own; reach for `createStoredStore` for an object of several fields and actions.
 * It needs the `storage` permission.
 * @param key - Where it is kept.
 * @param initial - What it holds before it is read, and when nothing is kept.
 * @example
 * ```tsx
 * import { Switch, useStored } from 'songstress/ui'
 *
 * export function Loud() {
 *   const [loud, setLoud, loading] = useStored('loud', false)
 *   return <Switch label="Loud" value={loud} disabled={loading} onChange={setLoud} />
 * }
 * ```
 */
export function useStored<Value = JsonValue>(key: string, initial: Value): [value: Value, set: (next: Value | ((was: Value) => Value)) => void, loading: boolean] {
  const store = valueStore(key)
  const kept = useStore(store, (state) => state.value)
  const loading = !useHydrated(store as StoredStore<unknown>)
  const latest = preact.useRef(initial)
  latest.current = initial
  const set = preact.useCallback(
    (next: Value | ((was: Value) => Value)) =>
      store.setState((state) => {
        const was = state.value === undefined ? latest.current : (state.value as Value)
        return { value: (typeof next === 'function' ? (next as (was: Value) => Value)(was) : next) as JsonValue }
      }),
    [store],
  )
  return [kept === undefined ? initial : (kept as Value), set, loading]
}
