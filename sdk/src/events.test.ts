import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HOOK_PERMISSIONS } from './manifest/rules/permissions'

// testdata/events.json is the catalogue of the server entry's hooks as
// Songstress publishes them (apps/pocketbase/internal/extensions/events.go,
// whose own test holds the server to the same file). Here the SDK is held to
// it: each hook's listener takes those types, needs that permission, and no
// server hook is left out.

interface Row {
  hook: string
  args: string[]
  permission: string | null
  consent: 'member' | 'named' | 'none'
  delivery: 'live' | 'reliable' | 'gathered'
}

const fixture = JSON.parse(readFileSync(new URL('../testdata/events.json', import.meta.url), 'utf8')) as { events: Row[] }
const hooksSource = readFileSync(new URL('./api/hooks.ts', import.meta.url), 'utf8')

/** Each server hook's listener argument types, as ServerHooks declares them. */
function declaredArgs(): Map<string, string[]> {
  const body = /export interface ServerHooks extends SharedHooks \{([\s\S]*?)\n\}/.exec(hooksSource)?.[1] ?? ''
  const out = new Map<string, string[]>()
  for (const [, hook, params] of body.matchAll(/^ {2}(on\w+)\(listener: \(([^)]*)\) =>/gm)) {
    out.set(hook, params.split(',').map((param) => param.split(':')[1].trim()))
  }
  return out
}

describe('the catalogue of server events', () => {
  it('is every server hook the SDK declares, with its permission and its arguments', () => {
    const declared = declaredArgs()
    expect([...declared.keys()].sort()).toEqual(fixture.events.map((row) => row.hook).sort())
    expect(Object.keys(HOOK_PERMISSIONS.server).sort()).toEqual(fixture.events.map((row) => row.hook).sort())
    for (const row of fixture.events) {
      expect(declared.get(row.hook), row.hook).toEqual(row.args)
      expect(HOOK_PERMISSIONS.server[row.hook as keyof typeof HOOK_PERMISSIONS.server], row.hook).toBe(row.permission)
    }
  })

  it("asks a member's yes for what tells their listening, and to name a member anywhere else", () => {
    // A hook under an admin's grant alone that tells what a member did names
    // them only with their yes to listening.read; the others are left out.
    const named = ['onAcquired', 'onAcquireFailed', 'onJamChange']
    for (const row of fixture.events) {
      const want = row.permission === 'listening.read' ? 'member' : named.includes(row.hook) ? 'named' : 'none'
      expect(row.consent, row.hook).toBe(want)
      expect(['live', 'reliable', 'gathered']).toContain(row.delivery)
    }
  })
})
