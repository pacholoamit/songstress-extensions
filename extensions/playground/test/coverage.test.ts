// Playground teaches every part of the SDK: everything the SDK records of
// itself (read below) is taught by a written lesson (its `covers`), waits for
// an unwritten one (src/pending.ts), or says why it is not here
// (src/notHere.ts). A type is covered through what names it: a covered value's
// declaration, and the types those name in turn. The test names each item it
// finds untaught, and each entry that names nothing the SDK has.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLIENT_HOOKS, MENU_LOCATIONS, PANEL_LOCATIONS, PERMISSIONS, PROVIDER_KINDS, SERVER_HOOKS } from 'songstress/manifest'
import { describe, expect, it } from 'vitest'
import { LESSONS } from '../src/lessons/index'
import { TRACKS } from '../src/lessons/tracks'
import { NOT_HERE } from '../src/notHere'
import { PENDING } from '../src/pending'

// What the SDK records of itself, read from the installed `songstress`
// package: its surface record (api/surface.txt), its manifest schema, its SPEC
// and its command's help.
//
// The names:
//   Button, createStoredStore      an export of any entry, by its name
//   commands.register              a member of the `songstress` object
//   permission:storage   hook:onPlay   menu:song/context   panel:album
//   provider:lyrics      manifest:engines   contributes:pages
//   setting:select       scope:device       action:invoke   screen:form
//   when:playing         cli:build   cli:--profile   cli:SONGSTRESS_TOKEN
//   testing:MockHost.run   testing:Mounted.press   testing:OpenedView.click
//   testing:MockHostOptions.admins, what a mock host is made with
//   to:catalog, a form of where a navigate goes   command:admin, a field of a command

/** The installed SDK's folder. */
const SDK = dirname(createRequire(import.meta.url).resolve('songstress/package.json'))

/** The surface record: each export's declarations, the runtime values among them, and the members table. */
interface Surface {
  /** Each export's declarations, by name (one a declaring entry). */
  readonly declarations: ReadonlyMap<string, readonly string[]>
  /** The exports that are values at run time (consts, functions, classes). */
  readonly values: ReadonlySet<string>
  /** The `songstress` object's members, by their dotted names. */
  readonly members: ReadonlySet<string>
}

function readSurface(): Surface {
  const text = readFileSync(join(SDK, 'api/surface.txt'), 'utf8')
  const declarations = new Map<string, string[]>()
  const values = new Set<string>()
  const members = new Set<string>()
  let section = ''
  const lines = text.split('\n')
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at] as string
    const header = /^== (.+) ==$/.exec(line)
    if (header) {
      section = header[1] as string
      continue
    }
    if (section === 'members') {
      const row = /^(?:shared|server|client|view) (\S+) needs /.exec(line)
      if (row) members.add(row[1] as string)
      continue
    }
    const named = /^([A-Za-z_$][\w$]*):( as above)?$/.exec(line)
    if (!named) continue
    const name = named[1] as string
    if (!declarations.has(name)) declarations.set(name, [])
    if (named[2]) continue
    const body: string[] = []
    while (at + 1 < lines.length && (lines[at + 1] as string) !== '') body.push(lines[(at += 1)] as string)
    const declaration = body.join('\n')
    declarations.get(name)?.push(declaration)
    if (/^export declare (const|function|class|let|var) /.test(declaration)) values.add(name)
  }
  return { declarations, values, members }
}

/** The exports a declaration names. */
function namedIn(declaration: string, exports: ReadonlyMap<string, unknown>): string[] {
  return [...new Set(declaration.match(/[A-Za-z_$][\w$]*/g) ?? [])].filter((word) => exports.has(word))
}

/** Each type an interface or a union of the record holds: `type: 'invoke'` of each member of `Action`. */
function kindsOf(surface: Surface, union: string): string[] {
  const [declaration = ''] = surface.declarations.get(union) ?? []
  const names = (declaration.split('=')[1] ?? '').match(/[A-Za-z_$][\w$]*/g) ?? []
  return names.flatMap((name) => {
    const [body = ''] = surface.declarations.get(name) ?? []
    const kind = /\n {4}type: '([^']+)';/.exec(body)
    return kind ? [kind[1] as string] : []
  })
}

/** The forms of where a navigate goes, each by the field that names it: `{ page }`, `{ catalog }`. */
function destinationsOf(surface: Surface): string[] {
  const [declaration = ''] = surface.declarations.get('Destination') ?? []
  return [...declaration.matchAll(/\{\n {4}([a-z]+):/g)].map((match) => match[1] as string)
}

/** The members an interface of the record declares. */
function membersOf(surface: Surface, name: string): string[] {
  const [body = ''] = surface.declarations.get(name) ?? []
  return [...body.matchAll(/^ {4}(?:readonly )?([A-Za-z_$][\w$]*)\??[(<:]/gm)].map((match) => match[1] as string)
}

/** The keys a `when` condition may name: the first cell of each row of the SPEC's table. */
function conditionKeys(spec: string): string[] {
  const lines = spec.split('\n')
  const start = lines.findIndex((line) => line.startsWith('| `platform` |'))
  const rows: string[] = []
  for (let at = start; at >= 0 && at < lines.length && (lines[at] as string).startsWith('| `'); at += 1) rows.push(lines[at] as string)
  return rows.flatMap((row) => [...(row.split('|')[1] ?? '').matchAll(/`([^`]+)`/g)].map((match) => match[1] as string))
}

/** The `songstress` command's commands, options and environment variables, from its help. */
function commandHelp(): string[] {
  const help = execFileSync(process.execPath, [join(SDK, 'src/cli/main.ts'), '--help'], { encoding: 'utf8' })
  const commands = [...help.matchAll(/^ {2}([a-z]+) {2,}/gm)].map((match) => `cli:${match[1]}`)
  const options = [...new Set(help.match(/--[a-z][a-z-]*/g) ?? [])].map((option) => `cli:${option}`)
  const env = [...new Set(help.match(/SONGSTRESS_[A-Z_]+/g) ?? [])].map((name) => `cli:${name}`)
  return [...commands, ...options, ...env]
}

/** Every name the SDK records but its types: those are covered through what names them. */
function sdkNames(surface: Surface): string[] {
  const schema = JSON.parse(readFileSync(join(SDK, 'schema/extension.v1.json'), 'utf8')) as {
    properties: Record<string, unknown>
    $defs: {
      contributes: { properties: Record<string, unknown> }
      command: { properties: Record<string, unknown> }
      setting: { properties: { type: { enum: string[] } } }
      settingScope: { enum: string[] }
    }
  }
  const spec = readFileSync(join(SDK, 'SPEC.md'), 'utf8')
  const hooks = [...new Set([...CLIENT_HOOKS, ...SERVER_HOOKS])]
  return [
    ...surface.values,
    ...surface.members,
    ...PERMISSIONS.map((name) => `permission:${name}`),
    ...hooks.map((name) => `hook:${name}`),
    ...MENU_LOCATIONS.map((name) => `menu:${name}`),
    ...PANEL_LOCATIONS.map((name) => `panel:${name}`),
    ...PROVIDER_KINDS.map((name) => `provider:${name}`),
    ...Object.keys(schema.properties).map((name) => `manifest:${name}`),
    ...Object.keys(schema.$defs.contributes.properties).map((name) => `contributes:${name}`),
    ...Object.keys(schema.$defs.command.properties).map((name) => `command:${name}`),
    ...schema.$defs.setting.properties.type.enum.map((name) => `setting:${name}`),
    ...schema.$defs.settingScope.enum.map((name) => `scope:${name}`),
    ...kindsOf(surface, 'Action').map((name) => `action:${name}`),
    ...kindsOf(surface, 'Screen').map((name) => `screen:${name}`),
    ...destinationsOf(surface).map((name) => `to:${name}`),
    ...conditionKeys(spec).map((name) => `when:${name}`),
    ...commandHelp(),
    ...['MockHost', 'MockHostOptions', 'Mounted', 'OpenedView'].flatMap((name) => membersOf(surface, name).map((member) => `testing:${name}.${member}`)),
  ]
}

const surface = readSurface()
const names = new Set(sdkNames(surface))
const types = [...surface.declarations.keys()].filter((name) => !surface.values.has(name))
const everything = new Set([...names, ...types])

const covered = LESSONS.flatMap((lesson) => lesson.covers)
const pending = Object.values(PENDING).flat()
const notHere = (name: string) => NOT_HERE.some(({ match }) => (typeof match === 'string' ? match === name : match.test(name)))
const accounted = new Set([...covered, ...pending, ...[...everything].filter(notHere)])

/** The types the accounted names reach through their declarations, and those types' in turn. */
function reached(): Set<string> {
  const seen = new Set<string>()
  const queue = [...accounted].filter((name) => surface.declarations.has(name))
  while (queue.length > 0) {
    const name = queue.pop() as string
    if (seen.has(name)) continue
    seen.add(name)
    for (const declaration of surface.declarations.get(name) ?? []) queue.push(...namedIn(declaration, surface.declarations))
  }
  return seen
}

describe('every part of the SDK', () => {
  it('is taught by a lesson, waits for one, or says why it is not here', () => {
    expect([...names].filter((name) => !accounted.has(name)).sort()).toEqual([])
  })

  it('has its types reached from what is taught', () => {
    const through = reached()
    expect(types.filter((name) => !through.has(name)).sort()).toEqual([])
  })

  it('is named as the SDK names it: no lesson, pending entry or row names what it does not have', () => {
    expect([...covered, ...pending].filter((name) => !everything.has(name)).sort()).toEqual([])
    const stale = NOT_HERE.filter(({ match }) => ![...everything].some((name) => (typeof match === 'string' ? match === name : match.test(name))))
    expect(stale.map(({ match }) => String(match))).toEqual([])
  })
})

describe('the lessons pending', () => {
  const folder = fileURLToPath(new URL('../src/lessons/', import.meta.url))
  const curriculum = TRACKS.flatMap((track) => track.lessons)
  const written = curriculum.filter((id) => existsSync(join(folder, id, 'lesson.ts')))

  it('are the lessons of the curriculum not written yet, each once', () => {
    expect(Object.keys(PENDING).sort()).toEqual(curriculum.filter((id) => !written.includes(id)).sort())
  })

  it('leave the index once written: it holds every written lesson', () => {
    expect(LESSONS.map((lesson) => lesson.id)).toEqual(written)
  })
})
