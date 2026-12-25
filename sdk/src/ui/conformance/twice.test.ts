import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Disposable, Side } from '../../api/index'
import type { PermissionName } from '../../manifest/schema'
import { viaSdk } from '../../test/viaSdk'
import { createMockHost, type MockHost, type MockHostOptions } from '../../testing'

// Conformance case 111 (SPEC.md, section 9): one id registered twice, through
// the SDK's own objects on the mock host, held to the table the server and
// the apps are held to (testdata/data/registered-twice.json).

interface Register {
  member: string
  args: unknown[]
}

interface Case {
  name: string
  sides: Side[]
  asks?: PermissionName[]
  first: Register
  disposed?: boolean
  second: Register
  times?: number
  late?: boolean
  said: string | null
}

const { cases } = JSON.parse(readFileSync(new URL('../../../testdata/data/registered-twice.json', import.meta.url), 'utf8')) as { cases: Case[] }
const ON_A_SIDE = cases.flatMap((c) => c.sides.map((side) => ({ ...c, side })))

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
  vi.restoreAllMocks()
})

const mock = (side: Side, asks: readonly PermissionName[] = [], versions?: MockHostOptions['versions']): MockHost =>
  (host = createMockHost({ side, manifest: { permissions: Object.fromEntries(asks.map((name) => [name, {}])) }, granted: [...asks], versions }))

/** A register with its functions made, each one of its own, and the id it names, when it names one. */
function given({ member, args }: Register) {
  const made = (value: unknown): unknown => {
    if (typeof value === 'string' && value.startsWith('$')) return () => null
    return value !== null && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, made(item)])) : value
  }
  return { member, args: args.map(made), id: args.length > 1 ? String(args[0]) : undefined }
}

describe('one id registered twice', () => {
  it.each(ON_A_SIDE)('111. $side: $name', (c) => {
    const said = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { registered } = mock(c.side, c.asks)
    const [first, second] = [given(c.first), given(c.second)]
    const call = viaSdk(c.side)
    const held = call(first.member, first.args) as Disposable
    const kept = registered(first.member, first.id)
    if (c.disposed) held.dispose()
    for (let i = 0; i < (c.times ?? 1); i++) call(second.member, second.args)
    if (c.late) held.dispose()
    expect(registered(second.member, second.id)).not.toBe(kept)
    expect(said.mock.calls).toEqual(c.said === null ? [] : [[`[mock.extension] ${c.said}`]])
    // Under another id, or with another register, the first goes on answering.
    if (!c.disposed && c.said === null && first.id !== undefined) expect(registered(first.member, first.id)).toBe(kept)
  })

  it('before API 0.1.18 an app said nothing of it, and a server refused the second', () => {
    const said = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const [one, two] = [() => ({ value: 1 }), () => ({ value: 2 })]
    const old = mock('client', [], { app: '0.1.17' })
    const first = viaSdk('client')('commands.register', ['go', one]) as Disposable
    viaSdk('client')('commands.register', ['go', two])
    expect(old.registered('commands.register', 'go')).toBe(two)
    // The first no longer holds the place: letting it go takes nothing away.
    first.dispose()
    expect(old.registered('commands.register', 'go')).toBe(two)
    expect(said).not.toHaveBeenCalled()
    old.remove()
    mock('server', [], { server: '0.1.17' })
    viaSdk('server')('commands.register', ['go', one])
    expect(() => viaSdk('server')('commands.register', ['go', two])).toThrow('"go" is registered already: dispose of it first')
  })
})
