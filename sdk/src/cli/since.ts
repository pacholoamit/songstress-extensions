// What `songstress check` warns of: a field of the manifest, a call in the
// extension's code, or a part of the declared interface its code writes (a
// component or a hook of songstress/ui, a node only a later vocabulary has),
// that hosts carry out only from a later API version than the lowest its
// `engines.songstress` takes. A host before that version refuses the manifest
// (every object of it is closed, and a part it needs may be left out only
// later), never serves the field, answers the call `not-available`, or draws
// the node as "needs a newer app". since.json dates
// each path of the manifest schema, each member of the API, each component and
// hook, and each node type by the first version that carries it out; `pnpm
// since:record` dates what is new at API_VERSION, and since.test.ts holds the
// file to the schema, to API_PERMISSIONS and to songstress/ui.

import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { compareVersions, parseRange, parseVersion, type Version } from '../manifest/semver.ts'
import type { Finding } from './check.ts'
import { ask } from './floor.ts'
import { sourcesOf } from './installed.ts'
import { withoutComments } from './source.ts'
import SINCE from './since.json' with { type: 'json' }
import { widerThanEngines } from './wider.ts'

/** A path of a manifest in since.json's form, and the JSON Pointer of its first place. */
interface Place {
  readonly path: string
  readonly pointer: string
}

const escaped = (key: string) => key.replaceAll('~', '~0').replaceAll('/', '~1')

/** Every path a manifest uses, in since.json's form: each key as it is written, `*` for an array's items, and
 * `=value` after a string's path for the string itself. */
export function placesOf(value: unknown, path = '', pointer = ''): Place[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => placesOf(item, `${path}/*`, `${pointer}/${index}`))
  if (typeof value === 'string') return path ? [{ path: `${path}=${value}`, pointer }] : []
  if (value === null || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, item]) => {
    const at = { path: `${path}/${key}`, pointer: `${pointer}/${escaped(key)}` }
    return [at, ...placesOf(item, at.path, at.pointer)]
  })
}

/** The version `since` dates `key` by, when it is later than `floor`. */
function laterThan(dates: Readonly<Record<string, string>>, key: string, floor: Version): string | undefined {
  const since = dates[key]
  const version = since === undefined ? null : parseVersion(since)
  return version && compareVersions(version, floor) > 0 ? since : undefined
}

const advice = (range: string, floor: Version, since: string) => `hosts carry it out from API ${since}, and ${ask(range, floor, since)}`

/** The manifest's fields that hosts carry out only from a later version than the floor: one finding a field, its
 * own parts left out. */
function newerFields(manifest: unknown, range: string, floor: Version): Finding[] {
  const found: Finding[] = []
  const warned: string[] = []
  const first = new Map<string, string>()
  for (const { path, pointer } of placesOf(manifest)) if (!first.has(path)) first.set(path, pointer)
  for (const [path, pointer] of [...first].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const since = laterThan(SINCE.fields, path, floor)
    if (!since || warned.some((above) => path.startsWith(`${above}/`) || path.startsWith(`${above}=`))) continue
    warned.push(path)
    const said = advice(range, floor, since)
    const message = path.includes('=') ? `"${path.slice(path.indexOf('=') + 1)}": ${said}` : `${said.charAt(0).toUpperCase()}${said.slice(1)}`
    found.push({ code: 'ENGINE_FIELD_NEWER', pointer, message })
  }
  return found
}

/** What a manifest may leave out only from a later version: a host before it refuses the manifest without it. */
const LEFT_OUT_SINCE = [{ of: '/permissions/network', key: 'hosts', since: '0.1.17', why: 'left out, for the admin to name' }]

/** The parts a manifest leaves out that a host before a later version than the floor asks for. */
function newerAbsences(manifest: unknown, range: string, floor: Version): Finding[] {
  const places = new Map(placesOf(manifest).map(({ path, pointer }) => [path, pointer]))
  return LEFT_OUT_SINCE.filter(
    ({ of, key, since }) => places.has(of) && !places.has(`${of}/${key}`) && compareVersions(parseVersion(since)!, floor) > 0,
  ).map(({ of, key, since, why }) => ({
    code: 'ENGINE_FIELD_NEWER',
    pointer: places.get(of)!,
    message: `"${key}" ${why}: ${advice(range, floor, since)}`,
  }))
}

/** Each member of the API (`jobs.start`), by the earliest version either entry carries it out from. */
function memberDates(): Record<string, string> {
  const dates: Record<string, string> = {}
  for (const [key, since] of Object.entries(SINCE.members as Record<string, string>)) {
    const member = key.slice(key.indexOf(' ') + 1)
    const known = dates[member]
    if (known === undefined || compareVersions(parseVersion(since)!, parseVersion(known)!) < 0) dates[member] = since
  }
  return dates
}

/** A call through a chain of names, as `songstress.jobs.start(` or `jobs\n  .start(`: the chain, then its arguments. */
const CALL = /(?<![\w$.])([A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)+)\s*\(/g

/** Each call through a chain of names in `text`: the chain with its spaces taken out, and where it starts. */
function callsIn(text: string): { chain: string; at: number }[] {
  return [...text.matchAll(CALL)].map((match) => ({ chain: (match[1] ?? '').replace(/\s+/g, ''), at: match.index }))
}

/** Whether a chain calls `member`: the member itself (`jobs.start`, of a `jobs` taken out of songstress), or the
 * member of songstress (`songstress.jobs.start`, or of a namespace's `sdk.songstress`); never another object's member
 * of the same name (`myQueue.jobs.start`). */
const calls = (chain: string, member: string) => chain === member || chain === `songstress.${member}` || chain.endsWith(`.songstress.${member}`)

/** The calls in the extension's code of members hosts carry out only from a later version than the floor: one
 * finding a member, at its first call. */
async function newerCalls(folder: string, range: string, floor: Version): Promise<Finding[]> {
  const dates = memberDates()
  const later = Object.keys(dates).filter((member) => laterThan(dates, member, floor))
  const found: Finding[] = []
  for (const file of await sourcesOf(folder, false)) {
    const text = await readFile(file, 'utf8')
    const made = callsIn(withoutComments(file, text))
    for (const member of later) {
      if (found.some((finding) => finding.message.startsWith(`songstress.${member}:`))) continue
      const call = made.find(({ chain }) => calls(chain, member))
      if (!call) continue
      const line = text.slice(0, call.at).split('\n').length
      const message = `songstress.${member}: ${advice(range, floor, dates[member]!)}`
      found.push({ code: 'ENGINE_CALL_NEWER', pointer: `${relative(folder, file)}:${line}`, message })
    }
  }
  return found.sort((a, b) => a.pointer.localeCompare(b.pointer, 'en', { numeric: true }))
}

/** An import of songstress/ui's own names, or a re-export of them: `import { Stack, type UiNode, useState as
 * useLocal } from 'songstress/ui'`, with a default before the braces or not, and `export { Stack } from …`. */
const UI_IMPORT = /\b(?:import\s*(?:[A-Za-z_$][\w$]*\s*,\s*)?|export\s*)\{([^}]*)\}\s*from\s*['"]songstress\/ui['"]/g

/** songstress/ui as a namespace: `import * as ui from 'songstress/ui'`, with a default before it or not. */
const UI_NAMESPACE = /\bimport\s*(?:[A-Za-z_$][\w$]*\s*,\s*)?\*\s*as\s+([A-Za-z_$][\w$]*)\s+from\s*['"]songstress\/ui['"]/g

/** A file that draws interface: it imports songstress/ui, or registers a page, a panel or a status item. Only such
 * a file's `type: '…'` is read as a node (a reducer's `{ type: 'select' }` elsewhere is no tree). */
const DRAWS = /['"]songstress\/ui['"]|\bui\s*\.\s*(?:pages|panels|status)\s*\.\s*register\s*\(/


/** A name reached through another: `ui.Stack`. */
const MEMBER = /(?<![\w$.])([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)/g

/** A node written by hand, as its type: `type: 'tabs'`. */
const NODE_TYPE = /\btype\s*:\s*(['"])([a-z][a-z-]*)\1/g

/** A name of songstress/ui the code uses, and where: an import of it, or its use through a namespace. */
interface Named {
  readonly name: string
  readonly at: number
}

/** The names of songstress/ui a file uses: each one it imports (never a type alone), and each it reaches
 * through a namespace import. */
function uiNamesIn(text: string): Named[] {
  const named: Named[] = []
  for (const match of text.matchAll(UI_IMPORT)) {
    for (const part of (match[1] ?? '').split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0]?.trim() ?? ''
      if (name && !name.startsWith('type ')) named.push({ name, at: match.index })
    }
  }
  const namespaces = new Set([...text.matchAll(UI_NAMESPACE)].map((match) => match[1]))
  for (const use of text.matchAll(MEMBER)) if (namespaces.has(use[1])) named.push({ name: use[2] ?? '', at: use.index })
  return named
}

/** The nodes a file that draws interface writes by hand, by their types (its code: comments blanked). */
function nodesIn(code: string): Named[] {
  if (!DRAWS.test(code)) return []
  return [...code.matchAll(NODE_TYPE)].map((match) => ({ name: match[2] ?? '', at: match.index }))
}

/** The parts of the declared interface the extension's code writes that hosts carry out only from a later version
 * than the floor: each component or hook of songstress/ui, at its first import, and each node only a later
 * vocabulary has, at its first place. */
async function newerUi(folder: string, range: string, floor: Version): Promise<Finding[]> {
  const kinds = [
    { dates: SINCE.ui as Record<string, string>, find: uiNamesIn, said: (name: string) => `songstress/ui's ${name}` },
    { dates: SINCE.nodes as Record<string, string>, find: nodesIn, said: (name: string) => `A "${name}" node` },
  ]
  const found: Finding[] = []
  const warned = new Set<string>()
  for (const file of await sourcesOf(folder, false)) {
    const text = await readFile(file, 'utf8')
    const code = withoutComments(file, text)
    for (const { dates, find, said } of kinds) {
      for (const { name, at } of find(code)) {
        const since = laterThan(dates, name, floor)
        if (!since || warned.has(said(name))) continue
        warned.add(said(name))
        const line = text.slice(0, at).split('\n').length
        found.push({ code: 'ENGINE_UI_NEWER', pointer: `${relative(folder, file)}:${line}`, message: `${said(name)}: ${advice(range, floor, since)}` })
      }
    }
  }
  return found.sort((a, b) => a.pointer.localeCompare(b.pointer, 'en', { numeric: true }))
}

/** What hosts the manifest's engines take would not carry out: its fields, more of them than they took, the calls in
 * its code, then the interface its code writes. */
export async function newerThanEngines(folder: string, manifest: { readonly engines: { readonly songstress: string } }): Promise<Finding[]> {
  const range = manifest.engines.songstress
  const floor = parseRange(range)?.from
  if (!floor) return []
  return [
    ...newerFields(manifest, range, floor),
    ...newerAbsences(manifest, range, floor),
    ...(await widerThanEngines(folder, manifest, range, floor)),
    ...(await newerCalls(folder, range, floor)),
    ...(await newerUi(folder, range, floor)),
  ]
}
