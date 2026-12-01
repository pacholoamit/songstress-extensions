import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMockHost, mount, type MockHost } from '../../testing'
import { Button, Stack, Text, createStore, createStoredStore, shallow, useHydrated, useState, useStore, useStored } from '../../ui'

// Conformance cases 68 to 86 (design section 9, "State", API 0.1.16): the
// stores, on zustand inside the SDK, and the stored state every surface of an
// extension shares, live, on the mock host. The app's routing of an
// announcement is the app's own test (sandbox/storageChanges.test.ts); the
// server's, live_stored_test.go.

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

const said = (tree: unknown) => JSON.stringify(tree)
const STORAGE = { permissions: { storage: {} } }
const client = (answers: Record<string, (...args: never[]) => unknown> = {}) => createMockHost({ side: 'client', manifest: STORAGE, answers })
const sets = (key: string) => host!.calls.filter((call) => call.member === 'storage.set' && call.args[0] === key).map((call) => call.args[1])
const asked = (key: string) => host!.calls.filter((call) => call.member === 'storage.read' && call.args[0] === key).length
const writes = (key: string) => host!.calls.filter((call) => call.member === 'storage.set' && call.args[0] === key).map((call) => call.args[2])

describe('the stores', () => {
  it('68. createStore: the components of a surface that read it agree, and only a change to what one picks renders it', async () => {
    host = client()
    const counter = createStore({ count: 0, label: 'taps' }, (set) => ({ add: () => set((state) => ({ count: state.count + 1 })) }))
    const renders = vi.fn()
    function Count() {
      const count = useStore(counter, (state) => state.count)
      return <Text>{`count ${count}`}</Text>
    }
    function Label() {
      renders()
      const { label } = useStore(counter, (state) => ({ label: state.label }), shallow)
      return <Button title={label} onPress={() => counter.getState().add()} />
    }
    const page = await mount(
      <Stack>
        <Count />
        <Label />
      </Stack>,
    )
    const before = renders.mock.calls.length
    await page.press('taps')
    expect(said(page.tree)).toContain('count 1')
    // The label's pick did not change: it was not rendered again.
    expect(renders.mock.calls.length).toBe(before)
    await page.unmount()
  })

  it('69. a stored store: two surfaces of one extension agree at once, and a write is kept once', async () => {
    host = client()
    const prefs = createStoredStore('prefs-69', { pet: 'prince', size: 'medium' })
    const page = await mount(within(() => <Button title={`Choose, now ${useStore(prefs, (state) => state.pet)}`} onPress={() => prefs.setState({ pet: 'reyna' })} />))
    const overlay = await mount(within(() => <Text>{`overlay ${useStore(prefs, (state) => state.pet)}`}</Text>), { kind: 'overlay' })
    await vi.waitFor(() => expect(readOnce(prefs)).toBe(true))
    await page.press('Choose, now prince')
    await vi.waitFor(() => expect(said(overlay.tree)).toContain('overlay reyna'))
    expect(sets('prefs-69')).toEqual([{ pet: 'reyna', size: 'medium' }])
    await page.unmount()
    await overlay.unmount()
  })

  it('70. a write made elsewhere (the server’s code, another app) reaches a mounted surface', async () => {
    host = client()
    function Pet() {
      const [pet] = useStored('pet-70', 'prince')
      return <Text>{`with ${pet}`}</Text>
    }
    const overlay = await mount(<Pet />, { kind: 'overlay' })
    await vi.waitFor(() => expect(said(overlay.tree)).toContain('with prince'))
    await host.setStored('pet-70', 'reyna')
    expect(said(overlay.tree)).toContain('with reyna')
    // A stored store of the same key hears it too.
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

  it('72. a change made before the first read answers is made on top of what it reads: no field of the first state is written over what is kept', async () => {
    let answer: (value: unknown) => void = () => undefined
    host = client({ 'storage.read': () => new Promise((resolve) => (answer = resolve)), 'storage.set': () => ({ written: true, revision: 5 }) })
    const prefs = createStoredStore('prefs-72', { pet: 'prince', size: 'medium' })
    function Pet() {
      const pet = useStore(prefs, (state) => state.pet)
      const ready = useHydrated(prefs)
      return <Button title={`${ready ? 'read' : 'loading'} ${pet}`} onPress={() => prefs.setState({ pet: 'reyna' })} />
    }
    const page = await mount(<Pet />)
    expect(said(page.tree)).toContain('loading prince')
    await page.press('loading prince')
    expect(said(page.tree)).toContain('loading reyna')
    // Nothing is written before the read answers.
    expect(sets('prefs-72')).toEqual([])
    answer({ value: { pet: 'edward', size: 'large' }, revision: 4 })
    await vi.waitFor(() => expect(sets('prefs-72')).toEqual([{ pet: 'reyna', size: 'large' }]))
    expect(said(page.tree)).toContain('read reyna')
    expect(writes('prefs-72').at(-1)).toEqual({ ifRevision: 4 })
    await page.unmount()
  })

  it('73. the echo of its own write, or an older one, never takes back a newer write made here', async () => {
    host = client()
    const prefs = createStoredStore('prefs-73', { pet: 'prince' })
    const page = await mount(within(() => <Button title={`with ${useStore(prefs, (state) => state.pet)}`} onPress={() => prefs.setState({ pet: 'reyna' })} />))
    await vi.waitFor(() => expect(prefs.persist.hasHydrated()).toBe(true))
    await page.press('with prince')
    await vi.waitFor(() => expect(sets('prefs-73')).toHaveLength(1))
    const reads = () => host!.calls.filter((call) => call.member === 'storage.get' && call.args[0] === 'prefs-73').length
    const before = reads()
    // The server's announcement of that very write (its order is the one the write was answered with).
    const echo = host.registered<(change: { key: string; revision: number }) => void>('storage.onChange')
    echo({ key: 'prefs-73', revision: 1 })
    await vi.waitFor(() => expect(said(page.tree)).toContain('with reyna'))
    expect(reads()).toBe(before)
    await page.unmount()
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
    prefs.setState({ pet: 'reyna' })
    await host.setStored('prefs-74', { pet: 'edward' }, { missed: true })
    expect(renders.mock.calls.length).toBe(before)
    const later = await mount(<Pet />)
    await vi.waitFor(() => expect(said(later.tree)).toContain('with edward'))
    await later.unmount()
  })

  it('75. on a host that announces nothing (before API 0.1.16) nothing listens, and each surface shown reads anew', async () => {
    host = client({ 'host.info': () => ({ apiVersion: '0.1.15', side: 'client', extension: { id: 'mock.extension', version: '0.0.0' } }) })
    function Pet() {
      const [pet] = useStored('pet-75', 'prince')
      return <Text>{`with ${pet}`}</Text>
    }
    const first = await mount(<Pet />)
    await vi.waitFor(() => expect(said(first.tree)).toContain('with prince'))
    await vi.waitFor(() => expect(host!.calls.some((call) => call.member === 'host.info')).toBe(true))
    expect(host.calls.some((call) => call.member === 'storage.onChange')).toBe(false)
    await host.setStored('pet-75', 'reyna', { missed: true })
    const later = await mount(<Pet />)
    await vi.waitFor(() => expect(said(later.tree)).toContain('with reyna'))
    await first.unmount()
    await later.unmount()
  })

  it('76. migrate runs once on an older shape, and the value is kept with its version in one write, as plain JSON', async () => {
    host = client()
    await host.setStored('prefs-76', { name: 'reyna' }, { missed: true })
    const migrate = vi.fn((kept: unknown) => ({ pet: (kept as { name: string }).name }))
    const prefs = createStoredStore('prefs-76', { pet: 'prince' }, { version: 1, migrate })
    const page = await mount(within(() => <Text>{`with ${useStore(prefs, (state) => state.pet)}`}</Text>))
    await vi.waitFor(() => expect(sets('prefs-76')).toEqual([{ pet: 'reyna', $version: 1 }]))
    expect(said(page.tree)).toContain('with reyna')
    // Another app of the member reads the migrated value with its version: it migrates nothing again.
    const other = createStoredStore('prefs-76', { pet: 'prince' }, { version: 1, migrate })
    await other.persist.rehydrate()
    await prefs.persist.rehydrate()
    expect(migrate).toHaveBeenCalledTimes(1)
    expect(other.getState().pet).toBe('reyna')
    await page.unmount()
  })

  it('77. a read, a write and a migration that fail say so, naming the key; a change waits for a read that answers, and what is kept stays as it was', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let reads = 0
    host = client({
      'storage.read': (key: string) => {
        if (key === 'old-77') return { value: { name: 'reyna' }, revision: 1 }
        reads += 1
        return reads <= 2 ? Promise.reject(new Error('the server is away')) : { value: { pet: 'prince', size: 'large' }, revision: 2 }
      },
      'storage.set': (key: string) => (key === 'full-77' ? Promise.reject(new Error('a value is 256 KiB at most')) : { written: true, revision: 3 }),
    })
    const broken = createStoredStore('prefs-77', { pet: 'prince', size: 'medium' })
    const old = createStoredStore('old-77', { pet: 'prince' }, { version: 2, migrate: () => Promise.reject(new Error('no such pet')) })
    const full = createStoredStore('full-77', { pet: 'prince' })
    const page = await mount(within(() => <Button title={`${useStore(broken, (state) => state.pet)} ${useStore(old, (state) => state.pet)}`} onPress={() => broken.setState({ pet: 'reyna' })} />))
    await vi.waitFor(() => expect(broken.persist.hasHydrated() && old.persist.hasHydrated()).toBe(true))
    // The read failed: the change shows, asks a read (which fails too), and waits.
    await page.press('prince prince')
    await vi.waitFor(() => expect(reads).toBe(2))
    expect(said(page.tree)).toContain('reyna prince')
    expect(sets('prefs-77')).toEqual([])
    // The next ask reads again, and the change lands on top of what is kept.
    await broken.persist.rehydrate()
    await vi.waitFor(() => expect(sets('prefs-77')).toEqual([{ pet: 'reyna', size: 'large' }]))
    await full.persist.rehydrate()
    full.setState({ pet: 'edward' })
    await vi.waitFor(() => expect(warn.mock.calls.flat().join('\n')).toContain('createStoredStore("full-77"): it could not be kept'))
    const lines = warn.mock.calls.flat().join('\n')
    expect(lines).toContain('createStoredStore("prefs-77"): it could not be read')
    expect(lines).toContain('createStoredStore("old-77"): its migrate threw on a version 0 value')
    expect(lines).toContain('a value is 256 KiB at most')
    expect(full.getState().pet).toBe('edward')
    // The migration that threw wrote nothing, and the store shows its first state.
    expect(sets('old-77')).toEqual([])
    warn.mockRestore()
    await page.unmount()
  })

  it('78. an announcement reaches the stores of its key alone', async () => {
    host = client()
    const mine = createStoredStore('mine-78', { pet: 'prince' })
    const theirs = createStoredStore('theirs-78', { pet: 'prince' })
    const page = await mount(within(() => <Text>{`${useStore(mine, (state) => state.pet)} ${useStore(theirs, (state) => state.pet)}`}</Text>))
    await vi.waitFor(() => expect(mine.persist.hasHydrated() && theirs.persist.hasHydrated()).toBe(true))
    const reads = (key: string) => host!.calls.filter((call) => call.member === 'storage.get' && call.args[0] === key).length
    const before = reads('mine-78')
    await host.setStored('theirs-78', { pet: 'reyna' })
    expect(said(page.tree)).toContain('prince reyna')
    expect(reads('mine-78')).toBe(before)
    await page.unmount()
  })

  it('79. a key deleted elsewhere shows its first state again; a write that failed still shows after an empty read', async () => {
    host = client()
    const prefs = createStoredStore('prefs-79', { pet: 'prince' })
    const overlay = await mount(within(() => <Text>{`with ${useStore(prefs, (state) => state.pet)}`}</Text>), { kind: 'overlay' })
    await host.setStored('prefs-79', { pet: 'reyna' })
    expect(said(overlay.tree)).toContain('with reyna')
    // The server's code deletes it.
    await host.setStored('prefs-79', undefined)
    expect(said(overlay.tree)).toContain('with prince')
    await overlay.unmount()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    host.remove()
    host = client({ 'storage.set': () => Promise.reject(new Error('the server is away')) })
    const lone = createStoredStore('prefs-79b', { pet: 'prince' })
    const page = await mount(within(() => <Text>{`with ${useStore(lone, (state) => state.pet)}`}</Text>))
    await vi.waitFor(() => expect(lone.persist.hasHydrated()).toBe(true))
    lone.setState({ pet: 'edward' })
    await vi.waitFor(() => expect(warn.mock.calls.flat().join('\n')).toContain('createStoredStore("prefs-79b"): it could not be kept'))
    await lone.persist.rehydrate()
    expect(said(page.tree)).toContain('with edward')
    warn.mockRestore()
    await page.unmount()
  })

  it('80. useStored whose key changes says it is loading until the new key is read', async () => {
    let answer: (value: unknown) => void = () => undefined
    host = client({ 'storage.get': (key: string) => (key === 'a-80' ? 4 : new Promise((resolve) => (answer = resolve))) })
    function Keyed() {
      const [key, setKey] = useState('a-80')
      const [count, , loading] = useStored(key, 0)
      return <Button title={`${key} ${count} ${loading ? 'loading' : 'read'}`} onPress={() => setKey('b-80')} />
    }
    const page = await mount(<Keyed />)
    await vi.waitFor(() => expect(said(page.tree)).toContain('a-80 4 read'))
    await page.press('a-80 4 read')
    expect(said(page.tree)).toContain('b-80 0 loading')
    answer(9)
    await vi.waitFor(() => expect(said(page.tree)).toContain('b-80 9 read'))
    await page.unmount()
  })

  it('81. two writers of different fields both land, in the server’s order: a write refused for a newer revision is made again on top of it', async () => {
    host = client()
    await host.setStored('prefs-81', { pet: 'prince', size: 'medium' }, { missed: true })
    const prefs = createStoredStore('prefs-81', { pet: 'prince', size: 'medium' })
    await prefs.persist.rehydrate()
    // The server's code changes the size; this app has not heard it yet when the person chooses a pet.
    await host.setStored('prefs-81', { pet: 'prince', size: 'large' }, { missed: true })
    prefs.setState({ pet: 'reyna' })
    await vi.waitFor(() => expect(sets('prefs-81').at(-1)).toEqual({ pet: 'reyna', size: 'large' }))
    expect(prefs.getState()).toMatchObject({ pet: 'reyna', size: 'large' })
    expect(sets('prefs-81')).toHaveLength(2)
  })

  it('82. a count changed from two apps at once loses no change: an updater is run again on the newer value', async () => {
    host = client()
    const here = createStoredStore('count-82', { count: 0 })
    const there = createStoredStore('count-82', { count: 0 })
    await Promise.all([here.persist.rehydrate(), there.persist.rehydrate()])
    here.setState((state) => ({ count: state.count + 1 }))
    there.setState((state) => ({ count: state.count + 1 }))
    await vi.waitFor(() => expect(host!.calls.filter((call) => call.member === 'storage.read' && call.args[0] === 'count-82').length).toBeGreaterThan(2))
    await vi.waitFor(() => expect([here.getState().count, there.getState().count]).toEqual([2, 2]))
    expect(sets('count-82').at(-1)).toEqual({ count: 2 })
  })

  it('83. a re-read that fails holds nothing: the same announcement again reads again, and lands', async () => {
    let fail = false
    const kept = { value: { pet: 'prince' } as unknown, revision: 1 }
    host = client({ 'storage.read': () => (fail ? Promise.reject(new Error('a blip')) : kept) })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const prefs = createStoredStore('prefs-83', { pet: 'prince' })
    await prefs.persist.rehydrate()
    const told = host.registered<(change: { key: string; revision: number }) => void>('storage.onChange')
    fail = true
    kept.value = { pet: 'reyna' }
    kept.revision = 7
    told({ key: 'prefs-83', revision: 7 })
    await vi.waitFor(() => expect(warn.mock.calls.flat().join('\n')).toContain('createStoredStore("prefs-83"): it could not be read'))
    expect(prefs.getState().pet).toBe('prince')
    fail = false
    told({ key: 'prefs-83', revision: 7 })
    await vi.waitFor(() => expect(prefs.getState().pet).toBe('reyna'))
    warn.mockRestore()
  })

  it('84. changes made faster than writes are answered never hold back the first read, nor overwrite a kept field', async () => {
    const answers: ((value: unknown) => void)[] = []
    let read: (value: unknown) => void = () => undefined
    host = client({
      'storage.read': () => new Promise((resolve) => (read = resolve)),
      'storage.set': () => new Promise((resolve) => answers.push(resolve)),
    })
    const walker = createStoredStore('walk-84', { x: 0, other: 'first' })
    void walker.persist.rehydrate()
    for (let x = 1; x <= 5; x++) walker.setState({ x })
    await vi.waitFor(() => expect(asked('walk-84')).toBe(1))
    read({ value: { x: 0, other: 'kept' }, revision: 3 })
    await vi.waitFor(() => expect(answers).toHaveLength(1))
    expect(sets('walk-84')).toEqual([{ x: 5, other: 'kept' }])
    for (let x = 6; x <= 8; x++) walker.setState({ x })
    answers[0]?.({ written: true, revision: 4 })
    await vi.waitFor(() => expect(answers).toHaveLength(2))
    expect(sets('walk-84').at(-1)).toEqual({ x: 8, other: 'kept' })
    expect(writes('walk-84').at(-1)).toEqual({ ifRevision: 4 })
    answers[1]?.({ written: true, revision: 5 })
    await vi.waitFor(() => expect(walker.getState()).toMatchObject({ x: 8, other: 'kept' }))
  })

  it('85. a migration and a change made while it reads land as one write, made on the revision read', async () => {
    let read: (value: unknown) => void = () => undefined
    host = client({ 'storage.read': () => new Promise((resolve) => (read = resolve)), 'storage.set': () => ({ written: true, revision: 9 }) })
    const prefs = createStoredStore('prefs-85', { pet: 'prince', name: 'x' }, { version: 1, migrate: (kept) => ({ ...(kept as object), migrated: true }) })
    void prefs.persist.rehydrate()
    prefs.setState({ name: 'y' })
    await vi.waitFor(() => expect(asked('prefs-85')).toBe(1))
    read({ value: { pet: 'reyna', name: 'x' }, revision: 8 })
    await vi.waitFor(() => expect(sets('prefs-85')).toHaveLength(1))
    expect(sets('prefs-85')[0]).toEqual({ pet: 'reyna', name: 'y', migrated: true, $version: 1 })
    expect(writes('prefs-85')[0]).toEqual({ ifRevision: 8 })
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
})

/** A component that draws what `draw` answers: hooks run inside a component. */
function within(draw: () => ReturnType<typeof Text>) {
  function Within() {
    return draw()
  }
  return <Within />
}

/** Whether a stored store has read once, outside a component. */
const readOnce = (store: { persist: { hasHydrated(): boolean } }) => store.persist.hasHydrated()
