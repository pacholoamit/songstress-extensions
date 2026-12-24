// Makes Playground's generated files from its lessons' own pieces, so nothing
// is written twice and a rebase regenerates them rather than merging them:
//
//   songstress.json         manifest/base.json, then each lesson's piece.json in
//                           course order; a permission's reason from
//                           manifest/permissions.json (what the person reads)
//   src/lessons/course.ts   every written lesson in course order: its words
//                           and facts, which both entries hold
//   src/lessons/sources.ts  the text of every file a lesson shows, read with
//                           ?raw, for the server entry alone: the guide draws
//                           it, and the app's lesson page asks for the file it
//                           shows (kit/codeRead.ts), so the package holds one
//                           copy of it
//   src/lessons/index.ts    the same lessons with their live parts, for the
//                           client entry alone
//   src/lessons/guides.ts   each lesson's live part in the server guide
//                           (guide.tsx), for the server entry
//   src/lessons/server.ts   every lesson's server.ts, for the server entry
//                           (src/server.ts), once a lesson has one
//   src/lessons/client.ts   every lesson's client.tsx, for the client entry
//                           (src/client.tsx) alone, once a lesson has one: what
//                           a lesson registers at the top level of client code
//                           (a listener that hears on every page), kept out of
//                           index.ts, which the tests read with no host
//   lessons.json            id, track, title and docs of each, for the docs site
//
// Run `pnpm manifest:playground` after adding or changing a lesson.
// test/manifest.test.ts fails when a committed file differs from what this
// makes.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { LessonMeta } from '../src/kit/types.ts'
import { TRACKS } from '../src/lessons/tracks.ts'

/** The folder of the extension. */
export const ROOT = fileURLToPath(new URL('..', import.meta.url))

type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
type JsonObject = { [key: string]: Json }

/** A lesson's folder, read. */
interface Folder {
  readonly meta: LessonMeta
  readonly piece: JsonObject | undefined
  readonly server: string | undefined
  /** Its client.ts(x): what it registers at the top level of client code. */
  readonly client: string | undefined
  /** Whether it has a live part in the server guide (guide.tsx). */
  readonly guide: boolean
}

const HEADER = '// Written by "pnpm manifest:playground" from each lesson\'s folder. Never edit it by hand.\n'

/** Every file this makes, by its path in the extension, with its text. */
export async function generate(root = ROOT): Promise<Record<string, string>> {
  const folders = await lessonsOf(root)
  const lessons = folders.map((folder) => folder.meta)
  const files: Record<string, string> = {
    'songstress.json': `${JSON.stringify(manifestOf(root, folders), null, 2)}\n`,
    'src/lessons/course.ts': courseIndex(folders),
    'src/lessons/sources.ts': sourcesIndex(folders),
    'src/lessons/index.ts': clientIndex(folders),
    'lessons.json': `${JSON.stringify(
      lessons.map(({ id, track, title, docs }) => ({ id, track, title, docs: docs.map((link) => link.path) })),
      null,
      2,
    )}\n`,
  }
  if (folders.some((folder) => folder.server)) {
    if (!['src/server.ts', 'src/server.tsx'].some((entry) => existsSync(join(root, entry)))) {
      throw new Error("A lesson has server code: write the server entry, src/server.ts, importing './lessons/server'")
    }
    files['src/lessons/server.ts'] = entryIndex(folders, 'server')
  }
  // The server entry's guide reads it, a live part or none.
  files['src/lessons/guides.ts'] = guideIndex(folders)
  if (folders.some((folder) => folder.client)) {
    if (!readFileSync(join(root, 'src/client.tsx'), 'utf8').includes("import './lessons/client'")) {
      throw new Error("A lesson has client code of its own: the client entry, src/client.tsx, must import './lessons/client'")
    }
    files['src/lessons/client.ts'] = entryIndex(folders, 'client')
  }
  return files
}

/** The written lessons, in course order, each held to the tracks. */
async function lessonsOf(root: string): Promise<Folder[]> {
  const shelf = join(root, 'src/lessons')
  const written = readdirSync(shelf, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(shelf, entry.name, 'lesson.ts')))
    .map((entry) => entry.name)
  const order = TRACKS.flatMap((track) => track.lessons)
  const unknown = written.filter((id) => !order.includes(id))
  if (unknown.length > 0) throw new Error(`No track lists ${unknown.join(', ')}: add each to src/lessons/tracks.ts`)
  const folders: Folder[] = []
  for (const id of order.filter((name) => written.includes(name))) {
    const folder = join(shelf, id)
    const { lesson } = (await import(pathToFileURL(join(folder, 'lesson.ts')).href)) as { lesson: LessonMeta }
    const track = TRACKS.find((candidate) => candidate.lessons.includes(id))
    if (lesson.id !== id) throw new Error(`src/lessons/${id}/lesson.ts says its id is ${lesson.id}`)
    if (lesson.track !== track?.id) throw new Error(`${id} is in the track ${track?.id}, not ${lesson.track}`)
    if (!existsSync(join(folder, 'practice.tsx'))) throw new Error(`${id} has no practice.tsx`)
    for (const part of lesson.code) {
      if (!existsSync(join(folder, part.file))) throw new Error(`${id} shows ${part.file}, which its folder does not hold`)
    }
    const piecePath = join(folder, 'piece.json')
    const piece = existsSync(piecePath) ? (JSON.parse(readFileSync(piecePath, 'utf8')) as JsonObject) : undefined
    const [server, client] = (['server', 'client'] as const).map((side) => [`${side}.ts`, `${side}.tsx`].find((name) => existsSync(join(folder, name))))
    // runs.store says the guide runs it live: so it does exactly when it has a guide part.
    const guide = existsSync(join(folder, 'guide.tsx'))
    if (lesson.runs.store !== guide) throw new Error(`${id}: runs.store is ${lesson.runs.store}, but it ${guide ? 'has' : 'has no'} guide.tsx`)
    folders.push({ meta: lesson, piece, server, client, guide })
  }
  return folders
}

/** base.json with every piece laid in, in course order. */
function manifestOf(root: string, folders: readonly Folder[]): JsonObject {
  const base = JSON.parse(readFileSync(join(root, 'manifest/base.json'), 'utf8')) as JsonObject
  const reasons = JSON.parse(readFileSync(join(root, 'manifest/permissions.json'), 'utf8')) as JsonObject
  const manifest = structuredClone(base)
  for (const { meta, piece } of folders) {
    if (!piece) continue
    const extra = Object.keys(piece).filter((key) => !['permissions', 'hooks', 'contributes'].includes(key))
    if (extra.length > 0) throw new Error(`${meta.id}'s piece.json may add permissions, hooks and contributes, not ${extra.join(', ')}`)
    if (piece.permissions) manifest.permissions = { ...(manifest.permissions as JsonObject), ...(piece.permissions as JsonObject) }
    if (piece.hooks) manifest.hooks = mergeHooks(manifest.hooks as JsonObject | undefined, piece.hooks as JsonObject)
    if (piece.contributes) manifest.contributes = mergeContributes(meta.id, manifest.contributes as JsonObject, piece.contributes as JsonObject)
  }
  manifest.permissions = withReasons(manifest.permissions as JsonObject, reasons)
  if (folders.some((folder) => folder.server)) manifest.entry = { server: 'dist/server.js', ...(manifest.entry as JsonObject) }
  return manifest
}

/** Each permission as the person reads it: its reason from permissions.json, else the piece's own. */
function withReasons(permissions: JsonObject, reasons: JsonObject): JsonObject {
  const out: JsonObject = {}
  for (const [name, given] of Object.entries(permissions)) {
    const chosen = (reasons[name] ?? given) as JsonObject
    if (typeof chosen.reason !== 'string') throw new Error(`The permission ${name} has no reason: add it to manifest/permissions.json`)
    out[name] = chosen
  }
  return out
}

function mergeHooks(was: JsonObject | undefined, added: JsonObject): JsonObject {
  const out: JsonObject = { ...was }
  for (const [side, names] of Object.entries(added)) {
    const kept = (out[side] as string[] | undefined) ?? []
    out[side] = [...kept, ...(names as string[]).filter((name) => !kept.includes(name))]
  }
  return out
}

function mergeContributes(lesson: string, was: JsonObject, added: JsonObject): JsonObject {
  const out: JsonObject = { ...was }
  for (const [point, value] of Object.entries(added)) {
    const kept = out[point]
    if (Array.isArray(value)) out[point] = joinList(`${lesson}: contributes.${point}`, (kept as Json[] | undefined) ?? [], value)
    // Lists by key: menus by location, providers by kind.
    else if (point === 'menus' || point === 'providers') out[point] = joinKeyed(`${lesson}: contributes.${point}`, (kept as JsonObject | undefined) ?? {}, value as JsonObject)
    else if (kept === undefined) out[point] = value
    else throw new Error(`${lesson}: contributes.${point} is declared already`)
  }
  return out
}

function joinKeyed(where: string, was: JsonObject, added: JsonObject): JsonObject {
  const out: JsonObject = { ...was }
  for (const [key, items] of Object.entries(added)) {
    out[key] = joinList(`${where}.${key}`, (out[key] as Json[] | undefined) ?? [], items as Json[])
  }
  return out
}

/** Two lists as one, refusing an id (or a key) declared twice. */
function joinList(where: string, kept: readonly Json[], added: readonly Json[]): Json[] {
  const nameOf = (item: Json) => (typeof item === 'object' && item !== null && !Array.isArray(item) ? (item.id ?? item.key ?? item.command) : undefined)
  const names = new Set(kept.map(nameOf).filter((name) => name !== undefined))
  for (const item of added) {
    const name = nameOf(item)
    if (name !== undefined && names.has(name)) throw new Error(`${where}: ${String(name)} is declared twice`)
    if (name !== undefined) names.add(name)
  }
  return [...kept, ...added]
}

/** A lesson's id as part of a name in code: text-input is textInput. */
const nameOf = (id: string) => id.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase())

/** A lesson's id as a key of an object in code: quoted when it is no name. */
const keyOf = (id: string) => (/^[a-z][a-z0-9]*$/i.test(id) ? id : `'${id}'`)

/** src/lessons/course.ts: every lesson's words and facts. */
function courseIndex(folders: readonly Folder[]): string {
  const imports = ["import type { LessonData } from '../kit/types'"]
  const names = folders.map(({ meta }) => {
    imports.push(`import { lesson as ${nameOf(meta.id)}Lesson } from './${meta.id}/lesson'`)
    return `  ${nameOf(meta.id)}Lesson,`
  })
  return `${HEADER}\n${imports.join('\n')}\n\n/** Every written lesson's words and facts, in course order: what both entries hold. */\nexport const COURSE: readonly LessonData[] = [\n${names.join('\n')}\n]\n`
}

/** src/lessons/sources.ts: the text of every file each lesson shows, as the build reads it (?raw), by lesson and file. */
function sourcesIndex(folders: readonly Folder[]): string {
  const imports: string[] = []
  const entries = folders.map(({ meta }) => {
    // A file shown in parts (a manifest piece's tabs) is read once.
    const files = [...new Set(meta.code.map((part) => part.file))]
    const texts = files.map((file, index) => {
      const local = `${nameOf(meta.id)}Code${index}`
      imports.push(`import ${local} from './${meta.id}/${file}?raw'`)
      return `'${file}': ${local}`
    })
    return `  ${keyOf(meta.id)}: { ${texts.join(', ')} },`
  })
  return `${HEADER}\n${imports.join('\n')}\n\n/** The text of each file every lesson shows, by lesson and file name: the server entry's alone. */\nexport const SOURCES: Readonly<Record<string, Readonly<Record<string, string>>>> = {\n${entries.join('\n')}\n}\n`
}

/** src/lessons/index.ts: every lesson with its live part, for the client entry. */
function clientIndex(folders: readonly Folder[]): string {
  const imports = ["import { withPractice } from '../kit/course'", "import { COURSE } from './course'"]
  const entries = folders.map(({ meta }) => {
    imports.push(`import { Practice as ${nameOf(meta.id)}Practice } from './${meta.id}/practice'`)
    return `  ${keyOf(meta.id)}: ${nameOf(meta.id)}Practice,`
  })
  return `${HEADER}\n${imports.join('\n')}\n\n/** Every written lesson, in course order, with its live part. */\nexport const LESSONS = withPractice(COURSE, {\n${entries.join('\n')}\n})\n`
}

/** src/lessons/guides.ts: each lesson's live part in the server guide, by id, for the server entry. */
function guideIndex(folders: readonly Folder[]): string {
  const imports = ["import type { GuidePart } from '../kit/types'"]
  const entries = folders.flatMap(({ meta, guide }) => {
    if (!guide) return []
    imports.push(`import { guide as ${nameOf(meta.id)}Guide } from './${meta.id}/guide'`)
    return [`  ${keyOf(meta.id)}: ${nameOf(meta.id)}Guide,`]
  })
  return `${HEADER}\n${imports.join('\n')}\n\n/** Each lesson's live part in the server guide, by id. */\nexport const GUIDES: Readonly<Record<string, GuidePart>> = ${entries.length === 0 ? '{}' : `{\n${entries.join('\n')}\n}`}\n`
}

/** src/lessons/server.ts or client.ts: what each lesson registers on that side, loaded by that side's entry. */
function entryIndex(folders: readonly Folder[], side: 'server' | 'client'): string {
  const imports = folders.flatMap((folder) => (folder[side] ? [`import './${folder.meta.id}/${side}'`] : []))
  return `${HEADER}\n${imports.join('\n')}\n`
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const [path, text] of Object.entries(await generate())) writeFileSync(join(ROOT, path), text)
}
