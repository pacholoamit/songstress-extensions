import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { LIMITS, LIST_PACE } from './limits'
import { VIEW_CAPS } from './ui/viewContract'

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as T
const table = read<{ limits: Record<string, number>; lists: Record<string, number> }>('../testdata/data/limits.json')

it('holds an extension to the server’s numbers (testdata/data/limits.json, which its Go test reads)', () => {
  expect(table.limits).toEqual({ ...LIMITS, viewBytes: VIEW_CAPS.fileBytes })
})

it('paces client code’s lists as the apps do, a minute of them within what the server takes', () => {
  expect(table.lists).toEqual(LIST_PACE)
  const inAMinute = LIST_PACE.atOnce + 60 * LIST_PACE.perSecond
  expect(inAMinute).toBeLessThan(Math.min(LIMITS.readsPerMinute, LIMITS.catalogueReadsPerMinute))
})

it('lets a server entry register all that a manifest can declare', () => {
  type Lists = Record<string, { maxItems: number }>
  const { $defs } = read<{ $defs: Record<string, { properties: Lists }> }>('../schema/extension.v1.json')
  const most = (def: string, list: string) => $defs[def]?.properties[list]?.maxItems ?? NaN
  const declared = ['commands', 'pages', 'panels', 'status', 'overlays', 'jobs', 'routes'].map((list) => most('contributes', list))
  const sources = Object.keys($defs.sourcesByKind?.properties ?? {}).map((kind) => most('sourcesByKind', kind))
  const signIn = 1
  const all = [...declared, ...sources, most('hooks', 'server'), signIn].reduce((sum, count) => sum + count)
  expect(all).toBeLessThan(LIMITS.registrations)
})
