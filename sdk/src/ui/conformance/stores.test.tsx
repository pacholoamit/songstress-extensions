import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SongstressError, type JsonValue } from '../../api/common'
import { asJson, diffPatch, mergePatch } from '../../mergePatch'
import { songstress } from '../../client'
import { createMockHost, mount, type MockHost, type MockHostOptions } from '../../testing'
import { MEMBER } from '../../testing/work'
import { Button, Stack, Text, createStore, createStoredStore, shallow, useConfirmed, useState, useStore, useStored } from '../../ui'

// Conformance cases 68 to 98, 103 to 108 and 111 (design section 9, "State", API 0.1.16; 103 to 108 and 111, 0.1.18): the
// stores, on zustand inside the SDK, and the stored state every surface of an
// extension shares, live, on the mock host. A change is data: the JSON Merge
// Patch (RFC 7396) between what was kept before it and after, merged by the
// server; a write whose answer was lost is sent again as it was, with its id,
// which the server recognises (API 0.1.18). The app's routing of an
// announcement is sandbox/sandboxes.test.ts; the server's merge, announcement
// and ids, merge_patch_test.go, live_stored_test.go and store_sent_test.go.
// None of these waits on a clock: a case of 84 to 98 or 103 to 111 awaits what it waits for
// as it happens (`until`). 111 is the store of an entry whose register is unheard (refused-registers.json, case 109):
// the apps hold the same on each adapter (packages/app's platform/tables.ts).

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

const said = (tree: unknown) => JSON.stringify(tree)
const STORAGE = { permissions: { storage: {} } }

type Bridge = { call(member: string, args: readonly unknown[]): Promise<unknown> }
const HOST = Symbol.for('songstress.host')
const slot = globalThis as unknown as Record<symbol, Bridge>

/** What a case waits for, heard as it happens: each call the code makes to the host, once the host recorded it (a
 * mounted surface's render is one), each warning said, each change of a store the case follows. */
const checks = new Set<() => void>()
const heard = (): void => {
  for (const check of [...checks]) check()
}

/** Resolves once `holds` is true: asked at once, then again at each of those events; never a clock. */
function until(holds: () => boolean, ...stores: { subscribe(listener: () => void): () => void }[]): Promise<void> {
  if (holds()) return Promise.resolve()
  return new Promise((resolve) => {
    const stops: (() => void)[] = []
    const check = () => {
      if (!holds()) return
      checks.delete(check)
      for (const stop of stops) stop()
      resolve()
    }
    checks.add(check)
    for (const store of stores) stops.push(store.subscribe(check))
  })
}

/** console.warn, quiet, each warning heard. */
const warnings = () => vi.spyOn(console, 'warn').mockImplementation(heard)

const client = (answers: Record<string, (...args: never[]) => unknown> = {}, versions?: { app?: string; server?: string }, more: MockHostOptions = {}) => {
  const made = createMockHost({ side: 'client', manifest: STORAGE, answers, versions, ...more })
  // Each call heard once the host recorded it; laid under anything a case lays over the bridge, which it stands on
  // (what the host says of itself, as which start of the entry it is in, reads through).
  const bridge = slot[HOST]!
  slot[HOST] = Object.assign(Object.create(bridge) as Bridge, {
    call(member: string, args: readonly unknown[]) {
      const answer = bridge.call(member, args)
      heard()
      return answer
    },
  })
  return made
}
const calls = (member: string, key: string) => host!.calls.filter((call) => call.member === member && call.args[0] === key)
const patches = (key: string) => calls('storage.patch', key).map((call) => call.args[1])
const sets = (key: string) => calls('storage.set', key).map((call) => call.args[1])
/** What the mock host keeps under `key`, read as client code reads it. */
async function readKept(key: string): Promise<unknown> {
  const before = host!.calls.length
  const { songstress } = await import('../../client')
  const value = await songstress.storage.get(key)
  ;(host!.calls as unknown[]).splice(before)
  return value
}

const WRITES: ReadonlySet<string> = new Set(['storage.patch', 'storage.set', 'storage.delete'])

/** What the host answers the code's writes (storage.patch, set and delete), meddled with: `lose` drops the answers of
 * the next writes (the host keeps what they did, and the code is told they failed, as when a connection drops while an
 * answer is on its way), `hold` keeps the next write's answer back until the function it answers is called, `refuse`
 * refuses the writes it picks by their arguments (the host keeps nothing of them). Put in place before the stores it
 * reaches are made: a store hears the host it was made under. */
function writeAnswers() {
  const bridge = slot[HOST]!
  let losing = 0
  let holding: Promise<void> | null = null
  let refusing: (args: readonly unknown[]) => boolean = () => false
  const refused: (readonly unknown[])[] = []
  slot[HOST] = {
    call(member, args) {
      if (WRITES.has(member) && refusing(args)) {
        refused.push(args)
        heard()
        return Promise.reject(new SongstressError('limit-exceeded', 'a value is 256 KiB at most'))
      }
      const answer = bridge.call(member, args)
      if (!WRITES.has(member)) return answer
      const gate = holding
      holding = null
      if (losing > 0) {
        losing -= 1
        return answer.then(() => Promise.reject(new SongstressError('failed', 'the answer was lost on its way')))
      }
      return gate ? answer.then(async (value) => (await gate, value)) : answer
    },
  }
  return {
    lose: (count = 1) => void (losing += count),
    refuse: (which: (args: readonly unknown[]) => boolean) => void (refusing = which),
    /** The arguments of each write refused, in order. */
    refused: refused as readonly (readonly unknown[])[],
    hold: (): (() => void) => {
      let release = () => undefined as void
      holding = new Promise<void>((resolve) => (release = resolve))
      return () => release()
    },
  }
}

/** A component that draws what `draw` answers: hooks run inside a component. */
function within(draw: () => ReturnType<typeof Text>) {
  function Within() {
    return draw()
  }
  return <Within />
}

describe('the stores', () => {
  it('68. createStore: the components of a surface that read it agree, and only a change to what one picks renders it', async () => {
    host = client()
    const counter = createStore({ count: 0, label: 'taps' }, (set) => ({ add: () => set((state) => ({ count: state.count + 1 })) }))
    const renders = vi.fn()
    function Label() {
      renders()
      const { label } = useStore(counter, (state) => ({ label: state.label }), shallow)
      return <Button title={label} onPress={() => counter.getState().add()} />
    }
    const page = await mount(
      <Stack>
        {within(() => <Text>{`count ${useStore(counter, (state) => state.count)}`}</Text>)}
        <Label />
      </Stack>,
    )
    const before = renders.mock.calls.length
    await page.press('taps')
    expect(said(page.tree)).toContain('count 1')
    expect(renders.mock.calls.length).toBe(before)
    await page.unmount()
  })

  it('69. two surfaces of one extension agree at once, and a change is sent once, as the patch of what changed', async () => {
    host = client()
    const prefs = createStoredStore('prefs-69', { pet: 'prince', size: 'medium' })
    const page = await mount(within(() => <Button title={`now ${useStore(prefs, (state) => state.pet)}`} onPress={() => prefs.setState({ pet: 'reyna' })} />))
    const overlay = await mount(within(() => <Text>{`overlay ${useStore(prefs, (state) => state.pet)}`}</Text>), { kind: 'overlay' })
    await vi.waitFor(() => expect(prefs.persist.hasHydrated()).toBe(true))
    await page.press('now prince')
    expect(said(overlay.tree)).toContain('overlay reyna')
    await vi.waitFor(() => expect(patches('prefs-69')).toEqual([{ pet: 'reyna' }]))
    expect(await readKept('prefs-69')).toEqual({ pet: 'reyna' })
    await page.unmount()
    await overlay.unmount()
  })

  it('70. a write made elsewhere (the server’s code, another app) reaches a mounted surface', async () => {
    host = client()
    const overlay = await mount(within(() => <Text>{`with ${useStored('pet-70', 'prince')[0]}`}</Text>), { kind: 'overlay' })
    await vi.waitFor(() => expect(host!.calls.some((call) => call.member === 'storage.onChange')).toBe(true))
    await host.setStored('pet-70', 'reyna')
    expect(said(overlay.tree)).toContain('with reyna')
    await overlay.unmount()
  })

  it('71. a change the app never heard is read when its live connection comes back', async () => {
    host = client()
    const prefs = createStoredStore('prefs-71', { pet: 'prince' })
    const overlay = await mount(within(() => <Text>{`with ${useStore(prefs, (state) => state.pet)}`}</Text>), { kind: 'overlay' })
    await vi.waitFor(() => expect(prefs.persist.hasHydrated()).toBe(true))
    await host.setStored('prefs-71', { pet: 'reyna' }, { missed: true })
    expect(said(overlay.tree)).toContain('with prince')
    await host.reconnect()
    expect(said(overlay.tree)).toContain('with reyna')
    await overlay.unmount()
  })

  it('72. a change made before the first read answers is sent at once as a patch, and no field of the first state is written over what is kept', async () => {
    host = client()
    await host.setStored('prefs-72', { pet: 'edward', size: 'large' }, { missed: true })
    const prefs = createStoredStore('prefs-72', { pet: 'prince', size: 'medium' })
    prefs.setState({ pet: 'reyna' })
    await vi.waitFor(() => expect(patches('prefs-72')).toEqual([{ pet: 'reyna' }]))
    await vi.waitFor(() => expect(prefs.getState()).toMatchObject({ pet: 'reyna', size: 'large' }))
    expect(await readKept('prefs-72')).toEqual({ pet: 'reyna', size: 'large' })
  })

  it('73. the echo of its own write reads nothing again', async () => {
    host = client()
    const prefs = createStoredStore('prefs-73', { pet: 'prince' })
    await prefs.persist.rehydrate()
    prefs.setState({ pet: 'reyna' })
    await vi.waitFor(() => expect(patches('prefs-73')).toHaveLength(1))
    await vi.waitFor(() => expect(calls('storage.read', 'prefs-73')).toHaveLength(1))
    // The mock announces client code's own write, as the server does: answered, it is skipped.
    await host.reconnect().catch(() => undefined)
    expect(prefs.getState().pet).toBe('reyna')
  })

  it('74. a surface that goes stops following; one shown later reads what is kept now', async () => {
    host = client()
    const renders = vi.fn()
    const prefs = createStoredStore('prefs-74', { pet: 'prince' })
    function Pet() {
      renders()
      return <Text>{`with ${useStore(prefs, (state) => state.pet)}`}</Text>
    }
    const first = await mount(<Pet />)
    await vi.waitFor(() => expect(prefs.persist.hasHydrated()).toBe(true))
    await first.unmount()
    const before = renders.mock.calls.length
    await host.setStored('prefs-74', { pet: 'edward' }, { missed: true })
    expect(renders.mock.calls.length).toBe(before)
    const later = await mount(<Pet />)
    await vi.waitFor(() => expect(said(later.tree)).toContain('with edward'))
    await later.unmount()
  })

  it('75. in an app before API 0.1.16 nothing new is called, and each surface shown reads anew', async () => {
    host = client({}, { app: '0.1.15' })
    const first = await mount(within(() => <Text>{`with ${useStored('pet-75', 'prince')[0]}`}</Text>))
    await vi.waitFor(() => expect(host!.calls.some((call) => call.member === 'host.info')).toBe(true))
    await host.setStored('pet-75', 'reyna', { missed: true })
    const later = await mount(within(() => <Text>{`with ${useStored('pet-75', 'prince')[0]}`}</Text>))
    await vi.waitFor(() => expect(said(later.tree)).toContain('with reyna'))
    expect(host.calls.some((call) => ['storage.onChange', 'storage.patch', 'storage.read'].includes(call.member))).toBe(false)
    await first.unmount()
    await later.unmount()
  })

  it('76. migrate runs once on an older shape, kept whole with its $version; a second app reading in between migrates nothing', async () => {
    host = client()
    await host.setStored('prefs-76', { name: 'reyna' }, { missed: true })
    const migrate = vi.fn((kept: unknown) => ({ pet: (kept as { name: string }).name }))
    const prefs = createStoredStore('prefs-76', { pet: 'prince' }, { version: 1, migrate })
    await prefs.persist.rehydrate()
    await vi.waitFor(() => expect(sets('prefs-76')).toEqual([{ pet: 'reyna', $version: 1 }]))
    const other = createStoredStore('prefs-76', { pet: 'prince' }, { version: 1, migrate })
    await other.persist.rehydrate()
    expect(migrate).toHaveBeenCalledTimes(1)
    expect(other.getState().pet).toBe('reyna')
    // Server code writes the whole value with no $version: the host keeps the version, nobody migrates again.
    await host.setStored('prefs-76', { pet: 'edward' })
    expect(await readKept('prefs-76')).toEqual({ pet: 'edward', $version: 1 })
    expect(migrate).toHaveBeenCalledTimes(1)
  })

  it('77. a read, a send and a migration that fail say so once, naming the key; the next event reads or sends again', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let away = true
    host = client({
      'storage.read': (key: string) =>
        key === 'old-77' ? { value: { name: 'reyna' }, revision: 1 } : away ? Promise.reject(new Error('the server is away')) : { value: { pet: 'prince', size: 'large' }, revision: 2 },
      'storage.patch': () => (away ? Promise.reject(new Error('a value is 256 KiB at most')) : { value: { pet: 'reyna', size: 'large' }, revision: 3 }),
    })
    const prefs = createStoredStore('prefs-77', { pet: 'prince', size: 'medium' })
    const old = createStoredStore('old-77', { pet: 'prince' }, { version: 2, migrate: () => Promise.reject(new Error('no such pet')) })
    await Promise.all([prefs.persist.rehydrate(), old.persist.rehydrate()])
    prefs.setState({ pet: 'reyna' })
    await vi.waitFor(() => expect(warn.mock.calls.flat().join('\n')).toContain('createStoredStore("prefs-77"): it could not be kept'))
    const lines = warn.mock.calls.flat().join('\n')
    expect(lines).toContain('createStoredStore("prefs-77"): it could not be read')
    expect(lines).toContain('createStoredStore("old-77"): its migrate threw on a version 0 value')
    expect(prefs.getState().pet).toBe('reyna')
    // The next event (a show, an announcement, a reconnect) reads and sends again.
    away = false
    await host.reconnect()
    await vi.waitFor(() => expect(prefs.getState()).toMatchObject({ pet: 'reyna', size: 'large' }))
    expect(calls('storage.set', 'old-77')).toEqual([])
    expect(old.getState().pet).toBe('prince')
    warn.mockRestore()
  })

  it('78. an announcement reaches the stores of its key alone', async () => {
    host = client()
    const mine = createStoredStore('mine-78', { pet: 'prince' })
    const theirs = createStoredStore('theirs-78', { pet: 'prince' })
    await Promise.all([mine.persist.rehydrate(), theirs.persist.rehydrate()])
    const before = calls('storage.read', 'mine-78').length
    await host.setStored('theirs-78', { pet: 'reyna' })
    expect(theirs.getState().pet).toBe('reyna')
    expect(calls('storage.read', 'mine-78').length).toBe(before)
  })

  it('79. a key deleted elsewhere shows its first state again', async () => {
    host = client()
    const prefs = createStoredStore('prefs-79', { pet: 'prince' })
    await prefs.persist.rehydrate()
    await host.setStored('prefs-79', { pet: 'reyna' })
    expect(prefs.getState().pet).toBe('reyna')
    await host.setStored('prefs-79', undefined)
    expect(prefs.getState().pet).toBe('prince')
  })

  it('80. useStored whose key changes says it is loading until the new key is read', async () => {
    let answer: (value: unknown) => void = () => undefined
    host = client({ 'storage.read': (key: string) => (key === 'a-80' ? { value: 4, revision: 1 } : new Promise((resolve) => (answer = resolve))) })
    function Keyed() {
      const [key, setKey] = useState('a-80')
      const [count, , loading] = useStored(key, 0)
      return <Button title={`${key} ${count} ${loading ? 'loading' : 'read'}`} onPress={() => setKey('b-80')} />
    }
    const page = await mount(<Keyed />)
    await vi.waitFor(() => expect(said(page.tree)).toContain('a-80 4 read'))
    await page.press('a-80 4 read')
    expect(said(page.tree)).toContain('b-80 0 loading')
    answer({ value: 9, revision: 2 })
    await vi.waitFor(() => expect(said(page.tree)).toContain('b-80 9 read'))
    await page.unmount()
  })

  it('81. two writers of different fields both land, in either order', async () => {
    for (const serverFirst of [true, false]) {
      host?.remove()
      host = client()
      const key = `prefs-81-${serverFirst}`
      await host.setStored(key, { pet: 'prince', size: 'medium' }, { missed: true })
      const prefs = createStoredStore(key, { pet: 'prince', size: 'medium' })
      await prefs.persist.rehydrate()
      if (serverFirst) await host.setStored(key, { pet: 'prince', size: 'large' }, { missed: true })
      prefs.setState({ pet: 'reyna' })
      await vi.waitFor(() => expect(patches(key)).toHaveLength(1))
      if (!serverFirst) {
        const { songstress } = await import('../../client')
        await songstress.storage.patch(key, { size: 'large' })
      }
      expect(await readKept(key)).toEqual({ pet: 'reyna', size: 'large' })
      await host.reconnect()
      expect(prefs.getState()).toMatchObject({ pet: 'reyna', size: 'large' })
    }
  })

  it('82. an updater that throws leaves the store as it was, and the next change works', async () => {
    host = client()
    const wallet = createStoredStore('wallet-82', { coins: 3 })
    await wallet.persist.rehydrate()
    const spend = () =>
      wallet.setState((state) => {
        if (state.coins < 5) throw new Error('not enough coins')
        return { coins: state.coins - 5 }
      })
    expect(spend).toThrow('not enough coins')
    expect(wallet.getState().coins).toBe(3)
    wallet.setState((state) => ({ coins: state.coins + 10 }))
    await vi.waitFor(() => expect(patches('wallet-82')).toEqual([{ coins: 13 }]))
    spend()
    await vi.waitFor(() => expect(patches('wallet-82')).toEqual([{ coins: 13 }, { coins: 8 }]))
    expect(await readKept('wallet-82')).toEqual({ coins: 8 })
  })

  it('83. a re-read that fails holds nothing: the next announcement reads again, and lands', async () => {
    let fail = false
    const value = { value: { pet: 'prince' } as unknown, revision: 1 }
    host = client({ 'storage.read': () => (fail ? Promise.reject(new Error('a blip')) : value) })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const prefs = createStoredStore('prefs-83', { pet: 'prince' })
    await prefs.persist.rehydrate()
    const told = host.registered<(change: { key: string; revision: number }) => void>('storage.onChange')
    fail = true
    value.value = { pet: 'reyna' }
    value.revision = 7
    told({ key: 'prefs-83', revision: 7 })
    await vi.waitFor(() => expect(warn.mock.calls.flat().join('\n')).toContain('createStoredStore("prefs-83"): it could not be read'))
    expect(prefs.getState().pet).toBe('prince')
    fail = false
    told({ key: 'prefs-83', revision: 7 })
    await vi.waitFor(() => expect(prefs.getState().pet).toBe('reyna'))
    warn.mockRestore()
  })

  it('84. a patch the server kept but whose answer was lost, sent again, gives the same value: one press of n + 1 is one', async () => {
    let lost = true
    let applied = 0
    host = client({
      'storage.patch': async (...args: never[]) => {
        const [key, patch] = args as unknown as [string, JsonValue]
        const kept = mergePatch((await readKept(key)) as JsonValue, patch)
        await host!.setStored(key, kept, { missed: true })
        applied += 1
        heard()
        if (lost) {
          lost = false
          throw new Error('the answer was lost on its way')
        }
        return { value: kept, revision: 10 }
      },
    })
    const warn = warnings()
    await host.setStored('n-84', { n: 5 }, { missed: true })
    const counter = createStoredStore('n-84', { n: 0 })
    await counter.persist.rehydrate()
    counter.setState((state) => ({ n: state.n + 1 }))
    await until(() => warn.mock.calls.length > 0)
    // The next change sends what is still unanswered again with it: the same value, never n + 2.
    counter.setState({ seen: true } as never)
    // It is sent again as it was, with its id, before the change made since (API 0.1.18).
    await until(() => applied === 3)
    expect(patches('n-84')).toEqual([{ n: 6 }, { n: 6 }, { seen: true }])
    const ids = calls('storage.patch', 'n-84').map((call) => call.args[3])
    expect(ids[1]).toEqual(ids[0])
    expect(ids[2]).toMatchObject({ sender: (ids[0] as { sender: string }).sender, sequence: (ids[0] as { sequence: number }).sequence + 1 })
    expect(await readKept('n-84')).toEqual({ n: 6, seen: true })
    expect(counter.getState().n).toBe(6)
    warn.mockRestore()
  })

  it('85. a nested object replaced by a smaller one is kept exactly as it shows', async () => {
    host = client()
    await host.setStored('look-85', { theme: { dark: true, accent: 'red', size: 2 } }, { missed: true })
    const look = createStoredStore('look-85', { theme: { dark: false } as Record<string, unknown> })
    await look.persist.rehydrate()
    look.setState({ theme: { dark: false } })
    await vi.waitFor(() => expect(patches('look-85')).toEqual([{ theme: { dark: false, accent: null, size: null } }]))
    expect(await readKept('look-85')).toEqual({ theme: { dark: false } })
    expect(look.getState().theme).toEqual({ dark: false })
  })

  it('86. a store made under an earlier host (an earlier test) hears nothing of the next one', async () => {
    host = client()
    const earlier = createStoredStore('prefs-86', { pet: 'prince' })
    await earlier.persist.rehydrate()
    host.remove()
    host = client()
    const now = createStoredStore('prefs-86', { pet: 'prince' })
    await now.persist.rehydrate()
    await host.setStored('prefs-86', { pet: 'reyna' })
    expect(now.getState().pet).toBe('reyna')
    expect(earlier.getState().pet).toBe('prince')
  })

  it('87. app and server of 0.1.16 or 0.1.15, in every pairing: what is kept is read, and what is set is kept, on useStored and a stored store', async () => {
    for (const app of ['0.1.16', '0.1.15']) {
      for (const server of ['0.1.16', '0.1.15']) {
        host?.remove()
        host = client({}, { app, server })
        await host.setStored('count-87', 5, { missed: true })
        await host.setStored('prefs-87', { pet: 'reyna', size: 'large' }, { missed: true })
        const page = await mount(within(() => {
          const [count, setCount] = useStored('count-87', 0)
          return <Button title={`count ${count}`} onPress={() => setCount((was) => was + 1)} />
        }))
        const prefs = createStoredStore('prefs-87', { pet: 'prince', size: 'medium' })
        await prefs.persist.rehydrate()
        await vi.waitFor(() => expect(said(page.tree)).toContain('count 5'))
        expect(prefs.getState()).toMatchObject({ pet: 'reyna', size: 'large' })
        await page.press('count 5')
        prefs.setState({ pet: 'edward' })
        await vi.waitFor(() => expect(said(page.tree)).toContain('count 6'))
        await vi.waitFor(async () => expect(await readKept('count-87')).toBe(6))
        await vi.waitFor(async () => expect(await readKept('prefs-87')).toEqual({ pet: 'edward', size: 'large' }))
        // None hangs, none loops: a bounded number of calls.
        expect(host.calls.length).toBeLessThan(40)
        await page.unmount()
      }
    }
  })

  it('88. the merge patch is RFC 7396’s: its own examples, and a difference that merges back into what it came from', () => {
    const vectors = JSON.parse(readFileSync(new URL('../../../testdata/merge-patch.json', import.meta.url), 'utf8')) as { target: JsonValue; patch: JsonValue; result: JsonValue }[]
    for (const { target, patch, result } of vectors) expect(mergePatch(target, patch)).toEqual(result)
    for (const { target, result } of vectors) {
      const patch = diffPatch(target, result)
      expect(patch === undefined ? target : mergePatch(target, patch)).toEqual(result)
    }
  })

  it('90. a versioned store sends nothing before a read answered: a value of an older shape kept before is migrated, never stamped new', async () => {
    host = client()
    await host.setStored('prefs-90', { name: 'reyna', $version: 1 }, { missed: true })
    const migrate = vi.fn((kept: unknown) => ({ pet: (kept as { name: string }).name }))
    const prefs = createStoredStore('prefs-90', { pet: 'prince', size: 'medium' }, { version: 2, migrate })
    prefs.setState({ size: 'large' })
    expect(patches('prefs-90')).toEqual([])
    await vi.waitFor(async () => expect(await readKept('prefs-90')).toEqual({ pet: 'reyna', size: 'large', $version: 2 }))
    expect(migrate).toHaveBeenCalledWith({ name: 'reyna' }, 1)
  })

  it('91. useStored keeps its value whole, a field that holds null among it', async () => {
    host = client()
    const page = await mount(within(() => {
      const [value, setValue] = useStored<Record<string, unknown>>('value-91', {})
      return <Button title={JSON.stringify(value)} onPress={() => setValue({ a: 1, b: null })} />
    }))
    await vi.waitFor(() => expect(said(page.tree)).toContain('{}'))
    await page.press('{}')
    await vi.waitFor(async () => expect(await readKept('value-91')).toEqual({ a: 1, b: null }))
    await page.unmount()
  })

  it('89. a version with a partialize that answers no object is refused when the store is made, saying what to do', () => {
    host = client()
    expect(() => createStoredStore('pet-89', { pet: 'prince' }, { version: 1, partialize: (state) => state.pet })).toThrow(/partialize must answer an object/)
  })

  it('92. a field set to undefined is removed, as one set to null is: sent, kept and shown alike, a nested one too', async () => {
    host = client()
    await host.setStored('pick-92', { selected: 'song-1', pet: 'prince', look: { dark: true, accent: 'red' } }, { missed: true })
    const pick = createStoredStore('pick-92', { pet: 'prince' } as { selected?: string; pet: string; look?: { dark?: boolean; accent?: string } })
    await pick.persist.rehydrate()
    pick.setState({ selected: undefined })
    expect(pick.getState().selected).toBeUndefined()
    await vi.waitFor(() => expect(patches('pick-92')).toEqual([{ selected: null }]))
    pick.setState({ look: { dark: true, accent: undefined } })
    await vi.waitFor(() => expect(patches('pick-92')).toEqual([{ selected: null }, { look: { accent: null } }]))
    expect(await readKept('pick-92')).toEqual({ pet: 'prince', look: { dark: true } })
    // The next read brings nothing back.
    await host.reconnect()
    expect(pick.getState()).toMatchObject({ pet: 'prince', look: { dark: true } })
    expect(pick.getState().selected).toBeUndefined()
    // What JSON keeps, and the difference that merges back into it.
    const after = { a: 1, b: undefined, c: [undefined, () => 1], d: new Date(0) }
    expect(asJson(after)).toEqual({ a: 1, c: [null, null], d: '1970-01-01T00:00:00.000Z' })
    // A toJSON is called once, as JSON.stringify calls it: one that answers its own object, or throws, never loops.
    const selfish = {
      a: 1,
      toJSON() {
        return this
      },
    }
    const throwing = {
      toJSON() {
        throw new Error('no')
      },
    }
    expect(asJson({ selfish, throwing })).toEqual({ selfish: { a: 1 } })
    expect(diffPatch({ a: 1, b: 2 }, { a: 1, b: undefined } as never)).toEqual({ b: null })
    const kept = { a: 1, b: { c: 2, d: 3 } }
    expect(mergePatch(kept, diffPatch(kept, { a: 1, b: { c: 2, d: undefined } } as never)!)).toEqual({ a: 1, b: { c: 2 } })
  })

  it('93. useStored set to undefined deletes its key: every surface shows its initial value again', async () => {
    host = client()
    await host.setStored('pet-93', 'reyna', { missed: true })
    const page = await mount(within(() => {
      const [pet, setPet] = useStored<string | undefined>('pet-93', 'prince')
      return <Button title={`with ${pet}`} onPress={() => setPet(undefined)} />
    }))
    await vi.waitFor(() => expect(said(page.tree)).toContain('with reyna'))
    await page.press('with reyna')
    await vi.waitFor(() => expect(calls('storage.delete', 'pet-93')).toHaveLength(1))
    expect(await readKept('pet-93')).toBeUndefined()
    expect(said(page.tree)).toContain('with prince')
    await host.reconnect()
    expect(said(page.tree)).toContain('with prince')
    expect(calls('storage.delete', 'pet-93')).toHaveLength(1)
    await page.unmount()
  })

  it('94. a change made while an async migrate waits is kept with the migration', async () => {
    host = client()
    await host.setStored('prefs-94', { name: 'reyna' }, { missed: true })
    let finish: () => void = () => undefined
    const migrate = vi.fn((kept: unknown) => new Promise<{ pet: string; size: string }>((resolve) => (finish = () => resolve({ pet: (kept as { name: string }).name, size: 'medium' }))))
    const prefs = createStoredStore('prefs-94', { pet: 'prince', size: 'medium' }, { version: 1, migrate })
    const read = prefs.persist.rehydrate()
    await vi.waitFor(() => expect(migrate).toHaveBeenCalled())
    prefs.setState({ size: 'large' })
    finish()
    await read
    await vi.waitFor(async () => expect(await readKept('prefs-94')).toEqual({ pet: 'reyna', size: 'large', $version: 1 }))
    expect(prefs.getState()).toMatchObject({ pet: 'reyna', size: 'large' })
    expect(migrate).toHaveBeenCalledTimes(1)
  })

  it('95. an older build of the extension never lowers the version kept: its patch leaves it, and the host keeps the higher one', async () => {
    host = client()
    await host.setStored('prefs-95', { pet: { name: 'reyna' }, size: 'medium', $version: 2 }, { missed: true })
    const migrate = vi.fn((kept: unknown) => kept as Record<string, JsonValue>)
    const older = createStoredStore('prefs-95', { pet: 'prince', size: 'medium' } as Record<string, unknown>, { version: 1, migrate })
    await older.persist.rehydrate()
    older.setState({ size: 'large' })
    await vi.waitFor(() => expect(patches('prefs-95')).toEqual([{ size: 'large' }]))
    expect(await readKept('prefs-95')).toEqual({ pet: { name: 'reyna' }, size: 'large', $version: 2 })
    // A whole write of the older build (a replace) keeps the newer version too.
    older.setState({ pet: 'edward', size: 'small' }, true)
    await vi.waitFor(() => expect(sets('prefs-95')).toHaveLength(1))
    expect(await readKept('prefs-95')).toEqual({ pet: 'edward', size: 'small', $version: 2 })
    // And the host keeps it over a patch that names a lower one (server code, a build before this one).
    const { songstress } = await import('../../client')
    await songstress.storage.patch('prefs-95', { size: 'tiny', $version: 1 })
    expect(await readKept('prefs-95')).toEqual({ pet: 'edward', size: 'tiny', $version: 2 })
    expect(migrate).not.toHaveBeenCalled()
  })

  it('97. useStored set to undefined before its first read answered still deletes its key', async () => {
    let reads = 0
    let answer: (value: unknown) => void = () => undefined
    host = client({
      'storage.read': async (key: string) => (++reads === 1 ? new Promise((resolve) => (answer = resolve)) : { value: await readKept(key), revision: 9 }),
    })
    await host.setStored('pet-97', 'reyna', { missed: true })
    const page = await mount(within(() => {
      const [pet, setPet, loading] = useStored<string | undefined>('pet-97', 'prince')
      return <Button title={`with ${pet} ${loading ? 'loading' : 'read'}`} onPress={() => setPet(undefined)} />
    }))
    await page.press('with prince loading')
    answer({ value: 'reyna', revision: 1 })
    await vi.waitFor(() => expect(said(page.tree)).toContain('with prince read'))
    expect(calls('storage.delete', 'pet-97')).toHaveLength(1)
    expect(await readKept('pet-97')).toBeUndefined()
    await page.unmount()
  })

  it('98. an older build on a server before 0.1.16 keeps the newer version too: it writes the higher one itself', async () => {
    host = client({}, { server: '0.1.15' })
    await host.setStored('prefs-98', { pet: { name: 'reyna' }, size: 'medium', $version: 2 }, { missed: true })
    const older = createStoredStore('prefs-98', { pet: 'prince', size: 'medium' } as Record<string, unknown>, { version: 1, migrate: (kept) => kept as Record<string, JsonValue> })
    await older.persist.rehydrate()
    older.setState({ size: 'large' })
    await vi.waitFor(() => expect(sets('prefs-98')).toHaveLength(1))
    expect(sets('prefs-98')[0]).toEqual({ pet: { name: 'reyna' }, size: 'large', $version: 2 })
  })

  it('103. a change whose answer was lost is sent again as it was, with its id: a later choice made elsewhere stays, in every pairing of app and server', async () => {
    const warn = warnings()
    for (const app of ['0.1.18', '0.1.15']) {
      for (const server of ['0.1.18', '0.1.16']) {
        host?.remove()
        host = client({}, { app, server })
        const key = `prefs-103-${app}-${server}`
        await host.setStored(key, { pet: 'prince', size: 'medium' }, { missed: true })
        writeAnswers().lose()
        const prefs = createStoredStore(key, { pet: 'prince', size: 'medium' })
        await prefs.persist.rehydrate()
        prefs.setState({ pet: 'reyna' })
        await until(() => warn.mock.calls.flat().join('\n').includes(`createStoredStore("${key}"): it could not be kept`))
        // It landed, but this app never heard so. Another app then chooses Edward, and this one reads it.
        expect(await readKept(key)).toEqual({ pet: 'reyna', size: 'medium' })
        await host.setStored(key, { pet: 'edward', size: 'medium' }, { missed: true })
        await prefs.persist.rehydrate()
        const writes = () => host!.calls.filter((call) => call.args[0] === key && ['storage.patch', 'storage.set'].includes(call.member))
        await until(() => writes().length === 2)
        const [first, again] = writes()
        expect(again).toEqual(first)
        // A server of 0.1.18 knows it: Edward stays, kept and shown. One before applies it once more, as it always did.
        const now = server === '0.1.18' ? 'edward' : 'reyna'
        await until(() => prefs.getState().pet === now, prefs)
        expect(await readKept(key)).toEqual({ pet: now, size: 'medium' })
        // And what is kept later is read, in every pairing.
        await host.setStored(key, { pet: 'prince', size: 'small' }, { missed: true })
        await prefs.persist.rehydrate()
        expect(prefs.getState()).toMatchObject({ pet: 'prince', size: 'small' })
      }
    }
    warn.mockRestore()
  })

  it('104. useStored’s whole value and its delete, sent again after a lost answer, never undo a later write', async () => {
    const warn = warnings()
    host = client()
    await host.setStored('count-104', 5, { missed: true })
    const answers = writeAnswers()
    answers.lose()
    const page = await mount(within(() => {
      const [count, setCount] = useStored<number | undefined>('count-104', 0)
      return (
        <Stack>
          <Button title={`count ${count}`} onPress={() => setCount((was) => (was ?? 0) + 1)} />
          <Button title="forget" onPress={() => setCount(undefined)} />
        </Stack>
      )
    }))
    // The page's renders reach the host as calls: each one heard.
    await until(() => said(page.tree).includes('count 5'))
    await page.press('count 5')
    await until(() => warn.mock.calls.length > 0)
    await host.setStored('count-104', 9, { missed: true })
    await host.reconnect()
    await until(() => calls('storage.set', 'count-104').length === 2)
    expect(await readKept('count-104')).toBe(9)
    await until(() => said(page.tree).includes('count 9'))
    // A delete whose answer was lost, then a value kept elsewhere: the delete sent again keeps it.
    answers.lose()
    await page.press('forget')
    await until(() => calls('storage.delete', 'count-104').length === 1)
    await host.setStored('count-104', 3, { missed: true })
    await host.reconnect()
    await until(() => calls('storage.delete', 'count-104').length === 2)
    expect(await readKept('count-104')).toBe(3)
    await until(() => said(page.tree).includes('count 3'))
    await page.unmount()
    warn.mockRestore()
  })

  it('105. a change the server refused is never sent again as it was: the next change carries it, from what shows', async () => {
    const warn = warnings()
    let refuse = true
    host = client({
      'storage.patch': (...args: never[]) => {
        const patch = (args as unknown as [string, JsonValue])[1]
        if (refuse) return Promise.reject(new SongstressError('limit-exceeded', 'a value is 256 KiB at most'))
        return { value: mergePatch({ pet: 'prince' }, patch), revision: 4 }
      },
    })
    const prefs = createStoredStore('prefs-105', { pet: 'prince', size: 'medium' })
    await prefs.persist.rehydrate()
    prefs.setState({ pet: 'reyna' })
    await until(() => warn.mock.calls.length > 0)
    refuse = false
    prefs.setState({ size: 'large' })
    await until(() => patches('prefs-105').length === 2)
    expect(patches('prefs-105')).toEqual([{ pet: 'reyna' }, { pet: 'reyna', size: 'large' }])
    const [first, next] = calls('storage.patch', 'prefs-105').map((call) => call.args[3] as { sequence: number })
    expect(next!.sequence).toBe(first!.sequence + 1)
    warn.mockRestore()
  })

  it('107. a change sent again after a lost answer, and refused this time, is never sent again as it was', async () => {
    const warn = warnings()
    host = client()
    await host.setStored('prefs-107', { pet: 'prince', size: 'medium' }, { missed: true })
    const answers = writeAnswers()
    const prefs = createStoredStore('prefs-107', { pet: 'prince', size: 'medium' })
    await prefs.persist.rehydrate()
    answers.lose()
    prefs.setState({ pet: 'reyna' })
    // Sent, and its answer lost: said.
    await until(() => warn.mock.calls.length > 0)
    expect(patches('prefs-107')).toHaveLength(1)
    // Every send of that change again is refused (the server's room is full meanwhile, say).
    answers.refuse((args) => (args[3] as { sequence?: number } | undefined)?.sequence === 1)
    prefs.setState({ size: 'large' })
    await until(() => answers.refused.length === 1)
    // Made while that refusal is on its way to the store, or after: either way the next change, which carries it.
    prefs.setState({ size: 'small' })
    await until(() => patches('prefs-107').length === 2)
    expect(patches('prefs-107')).toEqual([{ pet: 'reyna' }, { pet: 'reyna', size: 'small' }])
    expect(answers.refused).toHaveLength(1)
    expect(await readKept('prefs-107')).toEqual({ pet: 'reyna', size: 'small' })
    warn.mockRestore()
  })

  it('106. a send answered after a later read: what it sent is in what was read, or written over since, and is never sent again', async () => {
    host = client()
    await host.setStored('prefs-106', { pet: 'prince', size: 'medium' }, { missed: true })
    const release = writeAnswers().hold()
    const prefs = createStoredStore('prefs-106', { pet: 'prince', size: 'medium' })
    await prefs.persist.rehydrate()
    prefs.setState({ pet: 'reyna' })
    await until(() => patches('prefs-106').length === 1)
    // Kept, its answer on its way; another app chooses Edward, and a surface shown meanwhile reads it.
    await host.setStored('prefs-106', { pet: 'edward', size: 'medium' }, { missed: true })
    await prefs.persist.rehydrate()
    release()
    await until(() => prefs.getState().pet === 'edward', prefs)
    prefs.setState({ size: 'large' })
    await until(() => patches('prefs-106').length === 2)
    expect(patches('prefs-106')).toEqual([{ pet: 'reyna' }, { size: 'large' }])
    expect(await readKept('prefs-106')).toEqual({ pet: 'edward', size: 'large' })
  })

  it('108. a change made while the app cannot reach the server shows at once, unconfirmed, and is confirmed once it was sent, each store told once, in order', async () => {
    host = client()
    await host.setStored('prefs-108', { pet: 'prince', size: 'medium' }, { missed: true })
    await host.setStored('pets-108', { count: 0 }, { missed: true })
    const prefs = createStoredStore('prefs-108', { pet: 'prince', size: 'medium' })
    const pets = createStoredStore('pets-108', { count: 0 })
    // Nothing waits before any answer.
    expect(prefs.persist.hasConfirmed()).toBe(true)
    const page = await mount(within(() => <Text>{`${useStore(prefs, (state) => state.pet)} ${useConfirmed(prefs) ? 'saved' : 'waiting'}`}</Text>))
    await prefs.persist.rehydrate()
    await pets.persist.rehydrate()
    expect(said(page.tree)).toContain('prince saved')
    const told: string[] = []
    prefs.persist.onConfirm((state) => told.push(`prefs ${state.pet}`))
    const stop = pets.persist.onConfirm((state) => told.push(`pets ${state.count}`))
    const twice = pets.persist.onConfirm((state) => told.push(`pets again ${state.count}`))
    twice()
    await host.offline()
    prefs.setState({ pet: 'reyna' })
    await until(() => said(page.tree).includes('reyna waiting'))
    expect(prefs.persist.hasConfirmed()).toBe(false)
    pets.setState({ count: 1 })
    prefs.setState({ pet: 'edward' })
    await until(() => said(page.tree).includes('edward waiting'))
    await until(() => !pets.persist.hasConfirmed(), pets)
    // Changed elsewhere meanwhile, another field: the app cannot hear it.
    await host.setStored('prefs-108', { pet: 'prince', size: 'large' }, { missed: true })
    expect(told).toEqual([])
    await host.reconnect()
    // Sent in the order made (Reyna, then Edward: the later stays), the field changed elsewhere kept; each store
    // confirmed once, the one that waited first first.
    expect(said(page.tree)).toContain('edward saved')
    expect(told).toEqual(['prefs edward', 'pets 1'])
    expect([prefs.persist.hasConfirmed(), pets.persist.hasConfirmed()]).toEqual([true, true])
    expect(prefs.getState()).toMatchObject({ pet: 'edward', size: 'large' })
    expect(await readKept('prefs-108')).toEqual({ pet: 'edward', size: 'large' })
    expect(await readKept('pets-108')).toEqual({ count: 1 })
    // Confirmed again only after it was not.
    stop()
    await host.reconnect()
    expect(told).toEqual(['prefs edward', 'pets 1'])
    await page.unmount()
  })

  it.each([false, true])('111. an entry whose hook of plays is unheard keeps what it stored (changed while away: %s); the member’s yes starts it again with the hook, its store still reading it, sent once', async (away) => {
    const permissions = { 'listening.read': {}, storage: {} }
    host = client({}, undefined, { manifest: { permissions, hooks: { client: ['onPlay'] } }, library: { yes: { [MEMBER]: [] } } })
    const warned = warnings()
    // The entry's top level, as it runs at each start: a hook of plays, and a store of the member's.
    const start = () => {
      const played: string[] = []
      songstress.hooks.onPlay((song) => void played.push(song.id))
      return { played, pets: createStoredStore('pets-111', { name: 'Prince' }) }
    }
    const first = start()
    await first.pets.persist.rehydrate()
    expect(() => host!.registered('hooks.onPlay')).toThrow(/Nothing is registered/)
    if (away) await host.offline()
    first.pets.setState({ name: 'Reyna' })
    await until(() => first.pets.persist.hasConfirmed() === !away && (away || patches('pets-111').length === 1), first.pets)
    // The yes: the app starts the entry again with it.
    host.setGranted(['listening.read'], { userId: MEMBER })
    const second = start()
    await second.pets.persist.rehydrate()
    expect([second.pets.getState(), second.pets.persist.hasConfirmed()]).toEqual([{ name: 'Reyna' }, !away])
    expect(() => host!.registered('hooks.onPlay')).not.toThrow()
    await host.reconnect()
    expect(second.pets.persist.hasConfirmed()).toBe(true)
    expect(patches('pets-111')).toEqual([{ name: 'Reyna' }])
    expect(await readKept('pets-111')).toEqual({ name: 'Reyna' })
    await host.emit('onPlay', { id: 's1', title: 'So What', artist: 'Miles Davis' }, { song: null, playing: true, positionS: 0, durationS: 0, volume: 1 })
    expect([first.played, second.played]).toEqual([[], ['s1']])
    expect(warned.mock.calls).toEqual([['[mock.extension] unheard: hooks.onPlay needs the listening.read permission, which is not granted: registers that need it register nothing until it is']])
    warned.mockRestore()
  })

  it('96. a key deleted while the app did not listen shows its first state again on the next read', async () => {
    host = client()
    const prefs = createStoredStore('prefs-96', { pet: 'prince' })
    await prefs.persist.rehydrate()
    await host.setStored('prefs-96', { pet: 'reyna' })
    expect(prefs.getState().pet).toBe('reyna')
    await host.setStored('prefs-96', undefined, { missed: true })
    await host.reconnect()
    expect(prefs.getState().pet).toBe('prince')
  })
})

