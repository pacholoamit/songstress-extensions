// The SDK's table of registers refused for a permission
// (testdata/data/refused-registers.json, SPEC.md section 8), as the mock
// host's own test and conformance case 109 hold it: the server's
// host/refused_test.go and the apps' session.test.ts read the same table.

import { readFileSync } from 'node:fs'
import { expect, vi } from 'vitest'
import type { Disposable } from '../api/index'
import type { PermissionName } from '../manifest/schema'
import { createMockHost, type MockHost } from '../testing'
import { MEMBER } from '../testing/work'

type Outcome = 'registers' | 'unheard' | 'throws' | 'rejects'

/** One case: a register, or a call, made where its permission stands so. */
export interface RefusedCase {
  name: string
  side: 'server' | 'client'
  member: string
  /** Its arguments, each "$fn" a function. */
  args: unknown[]
  asked: PermissionName[]
  granted: PermissionName[]
  /** The member signed in's own yeses; left out, they said yes to every one. */
  yes?: PermissionName[]
  outcome: Outcome
  message?: string
  /** Another member that needs the same permission, registered after: unheard, and said nothing more. */
  again?: string
  /** The one line an unheard register says. */
  warns?: string
  /** The grant given, and the register again in the entry started with it. */
  then?: { granted: PermissionName[]; yes?: PermissionName[]; outcome: Outcome }
}

export const REFUSED_CASES = (
  JSON.parse(readFileSync(new URL('../../testdata/data/refused-registers.json', import.meta.url), 'utf8')) as { cases: RefusedCase[] }
).cases

/** How a case's member is called: through the bridge, or through the SDK's own objects. */
export type CallOf = (member: string, args: unknown[]) => unknown

const fnify = (value: unknown): unknown => {
  if (value === '$fn') return () => null
  if (Array.isArray(value)) return value.map(fnify)
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fnify(item)]))
  return value
}

/** The id a register names, when it names one ("$fn" is its handler). */
const idOf = (c: RefusedCase): string | undefined => (typeof c.args[0] === 'string' && c.args[0] !== '$fn' ? c.args[0] : undefined)

async function holdTo(host: MockHost, c: RefusedCase, call: CallOf, outcome: Outcome): Promise<void> {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  try {
    await answered(host, c, call, outcome)
    // Unheard, the test's output says so once for the permission, however many need it.
    expect(warned.mock.calls).toEqual(outcome === 'unheard' ? [[`[mock.extension] ${c.warns}`]] : [])
  } finally {
    warned.mockRestore()
  }
}

async function answered(host: MockHost, c: RefusedCase, call: CallOf, outcome: Outcome): Promise<void> {
  const args = fnify(c.args) as unknown[]
  if (outcome === 'throws') {
    expect(() => call(c.member, args)).toThrow(expect.objectContaining({ code: 'permission-denied', message: c.message }))
    return
  }
  const answer = call(c.member, args)
  if (outcome === 'rejects') {
    await expect(answer).rejects.toMatchObject({ code: 'permission-denied' })
    return
  }
  expect(typeof (answer as Disposable).dispose).toBe('function')
  if (c.again) call(c.again, [() => null])
  const kept = () => host.registered(c.member, idOf(c))
  if (outcome === 'registers') expect(kept).not.toThrow()
  else expect(kept).toThrow(/Nothing is registered/)
}

/** Holds a case on a mock host set as it says, then, when it has one, its grant: given with host.setGranted, the
 * entry's registrations end as its start again ends them, and the register made again lands. */
export async function holdRefusedCase(c: RefusedCase, call: (host: MockHost) => CallOf): Promise<void> {
  const host = createMockHost({
    side: c.side,
    manifest: { permissions: Object.fromEntries(c.asked.map((name) => [name, {}])) },
    granted: c.granted,
    library: c.yes === undefined ? {} : { yes: { [MEMBER]: c.yes } },
  })
  try {
    await holdTo(host, c, call(host), c.outcome)
    if (!c.then) return
    host.setGranted(c.then.granted)
    if (c.then.yes) host.setGranted(c.then.yes, { userId: MEMBER })
    await holdTo(host, c, call(host), c.then.outcome)
  } finally {
    host.remove()
  }
}
