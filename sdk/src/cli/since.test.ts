import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { API_PERMISSIONS } from '../host'
import { MANIFEST_SCHEMA } from '../manifest/schema'
import { schemaPaths } from '../test/schemaPaths'
import * as ui from '../ui'
import { isOurs } from '../ui/runtime/children'
import { VOCABULARY_3 } from '../ui/runtime/readback'
import { API_VERSION } from '../version'
import { newerThanEngines, placesOf } from './since.ts'

// since.json dates every path a manifest can take and every member of the
// API. A path or a member it does not date fails here, and
//
//   pnpm --dir packages/extensions since:record
//
// dates it at API_VERSION (and drops what is gone): what a version adds is
// carried out by hosts from that version.

const FILE = fileURLToPath(new URL('./since.json', import.meta.url))
const recording = process.env.SONGSTRESS_SINCE_RECORD === '1'

interface Since {
  note: string
  fields: Record<string, string>
  members: Record<string, string>
  ui: Record<string, string>
  nodes: Record<string, string>
}

/** Each key dated as `kept` dates it, a new one at API_VERSION. */
const dated = (kept: Record<string, string>, keys: readonly string[]) => Object.fromEntries([...keys].sort().map((key) => [key, kept[key] ?? API_VERSION]))

const members = Object.entries(API_PERMISSIONS).flatMap(([side, table]) => Object.keys(table).map((member) => `${side} ${member}`))

/** What songstress/ui's code writes a tree with: its components (the runtime's own mark) and its hooks. Its reader,
 * its caps and `confirmed` (an action) need nothing of a host. */
const uiNames = Object.entries(ui)
  .filter(([name, value]) => isOurs(value) || /^use[A-Z]/.test(name))
  .map(([name]) => name)

/** Vocabulary 3's node types, but the nine an earlier vocabulary already named: a screen (`list`, `grid`, `tree`),
 * a form's field (`text-field`, `switch`, `checkbox`, `slider`, `date-picker`) or a shelf's `card`. A node written by
 * hand with one of those may be either, so it is never dated. */
const EARLIER = new Set(['list', 'grid', 'tree', 'card', 'text-field', 'switch', 'checkbox', 'slider', 'date-picker'])
const nodeTypes = [...VOCABULARY_3].filter((type) => !EARLIER.has(type))

/** The file as the recorder writes it: every key sorted, so a record never moves what it keeps. */
const written = (since: Since) => `${JSON.stringify(since, null, 2)}\n`

/** What the recorder makes of what is kept: each path and member dated as it is, a new one at API_VERSION. */
const recorded = (kept: Since): Since => ({
  note: kept.note,
  fields: dated(kept.fields, schemaPaths(MANIFEST_SCHEMA)),
  members: dated(kept.members, members),
  ui: dated(kept.ui ?? {}, uiNames),
  nodes: dated(kept.nodes ?? {}, nodeTypes),
})

describe('since.json', () => {
  it(recording ? 'dates what is new at API_VERSION' : 'dates every path of the schema and every member of the API, and nothing else', () => {
    const text = readFileSync(FILE, 'utf8')
    const now = written(recorded(JSON.parse(text) as Since))
    if (recording) writeFileSync(FILE, now)
    // The text itself, its order too: a file a hand edited in another order would be moved whole by the next record.
    expect((recording ? readFileSync(FILE, 'utf8') : text) === now, 'src/cli/since.json is not what the recorder writes: run "pnpm --dir packages/extensions since:record".').toBe(true)
  })

  it('is recorded the same way every time: a second record moves nothing', () => {
    const once = recorded(JSON.parse(readFileSync(FILE, 'utf8')) as Since)
    expect(written(recorded(JSON.parse(written(once)) as Since))).toBe(written(once))
    expect(Object.keys(once.members)).toEqual(Object.keys(once.members).sort())
    expect(Object.keys(once.fields)).toEqual(Object.keys(once.fields).sort())
  })

  it('dates songstress/ui’s components and hooks, and the node types only vocabulary 3 has', () => {
    const since = JSON.parse(readFileSync(FILE, 'utf8')) as Since
    expect(Object.keys(since.ui)).toEqual(expect.arrayContaining(['Stack', 'Button', 'Canvas', 'useState', 'useStored']))
    expect(Object.keys(since.ui)).not.toContain('readScreen')
    expect(Object.keys(since.ui)).not.toContain('confirmed')
    expect(Object.keys(since.nodes)).toEqual(expect.arrayContaining(['tabs', 'box', 'canvas', 'play-button']))
    expect(Object.keys(since.nodes)).not.toContain('list')
  })

  it('reads a manifest in the form it dates: keys as written, * for items, =value for a string', () => {
    const places = placesOf({ contributes: { menus: { 'song/context': [{ command: 'x' }] } } })
    expect(places).toEqual([
      { path: '/contributes', pointer: '/contributes' },
      { path: '/contributes/menus', pointer: '/contributes/menus' },
      { path: '/contributes/menus/song/context', pointer: '/contributes/menus/song~1context' },
      { path: '/contributes/menus/song/context/*/command', pointer: '/contributes/menus/song~1context/0/command' },
      { path: '/contributes/menus/song/context/*/command=x', pointer: '/contributes/menus/song~1context/0/command' },
    ])
    // Every path it reads of a real manifest is one the schema names (a free string's value is no path of its own).
    const example = JSON.parse(readFileSync(new URL('../../examples/tunelog/songstress.json', import.meta.url), 'utf8')) as object
    const known = new Set(schemaPaths(MANIFEST_SCHEMA))
    const unknown = placesOf(example).filter(({ path }) => !known.has(path) && !known.has(path.split('=')[0]!.replace(/\/\*$/, '')))
    expect(unknown.map(({ path }) => path)).toEqual([])
  })
})

describe('songstress check, of a host older than the engines allow', () => {
  let folder = ''

  afterEach(async () => {
    if (folder) await rm(folder, { recursive: true, force: true })
  })

  async function extension(sources: Record<string, string> = {}): Promise<string> {
    folder = await mkdtemp(join(tmpdir(), 'songstress-since-'))
    await mkdir(join(folder, 'src'), { recursive: true })
    for (const [name, text] of Object.entries(sources)) await writeFile(join(folder, 'src', name), text)
    return folder
  }

  it('warns of hosts left out for the admin to name, which a host before 0.1.17 refuses', async () => {
    const asking = (songstress: string, network: object) => ({ engines: { songstress }, permissions: { network: { reason: 'Reach your server.', ...network } } })
    const folder = await extension()
    const [found, ...more] = await newerThanEngines(folder, asking('^0.1.11', {}))
    expect(more).toEqual([])
    expect(found).toEqual({
      code: 'ENGINE_FIELD_NEWER',
      pointer: '/permissions/network',
      message:
        '"hosts" left out, for the admin to name: hosts carry it out from API 0.1.17, and engines.songstress "^0.1.11" takes hosts from 0.1.11: ask for "^0.1.17".',
    })
    expect(await newerThanEngines(folder, asking('^0.1.17', {}))).toEqual([])
    expect(await newerThanEngines(folder, asking('^0.1.11', { hosts: ['a.example'] }))).toEqual([])
  })

  it('warns of a field a host before the newest it uses refuses, once, at its place', async () => {
    const manifest = {
      engines: { songstress: '^0.1.0' },
      contributes: {
        status: [{ id: 'sync', title: 'Sync', render: 'server' }],
        panels: [{ id: 'facts', title: 'Facts', render: 'server', location: 'playlist' }],
      },
    }
    const found = await newerThanEngines(await extension(), manifest)
    expect(found.map(({ code, pointer }) => [code, pointer])).toEqual([
      ['ENGINE_FIELD_NEWER', '/contributes/panels/0/location'],
      ['ENGINE_FIELD_NEWER', '/contributes/status'],
    ])
    expect(found[1]!.message).toBe('Hosts carry it out from API 0.1.4, and engines.songstress "^0.1.0" takes hosts from 0.1.0: ask for "^0.1.4".')
    expect(found[0]!.message).toMatch(/^"playlist": hosts carry it out from API 0\.1\.4/)
  })

  it('says nothing when the engines ask for the version that carries it out', async () => {
    const manifest = { engines: { songstress: '^0.1.4' }, contributes: { status: [{ id: 'sync', title: 'Sync', render: 'server' }] } }
    expect(await newerThanEngines(await extension(), manifest)).toEqual([])
  })

  it('warns of a call in the code, at its first line, and never of a test', async () => {
    const manifest = { engines: { songstress: '^0.1.0' } }
    const sources = {
      'server.ts': "import { songstress } from 'songstress/server'\n\nawait songstress.jobs\n  .start('sync')\nsongstress.ui.notify({ title: 'Hi' }, { userId: 'a' })\n",
      'server.test.ts': "songstress.providers.artistInfo.register('x', {})\n",
    }
    const found = await newerThanEngines(await extension(sources), manifest)
    expect(found.map(({ code, pointer, message }) => [code, pointer, message.split(':')[0]])).toEqual([
      ['ENGINE_CALL_NEWER', 'src/server.ts:3', 'songstress.jobs.start'],
      ['ENGINE_CALL_NEWER', 'src/server.ts:5', 'songstress.ui.notify'],
    ])
  })

  it('never warns of a call in a comment, or of another object’s member of the same name', async () => {
    const manifest = { engines: { songstress: '^0.1.0' } }
    const sources = {
      'server.ts': "import { songstress } from 'songstress/server'\n// await songstress.jobs.start('sync')\n/* songstress.ui.notify({ title: 'Hi' }) */\nconst myQueue = { jobs: { start: (id: string) => id } }\nmyQueue.jobs.start('sync') // songstress.jobs.start(\nexport { songstress }\n",
    }
    const found = await newerThanEngines(await extension(sources), manifest)
    expect(found.filter(({ code }) => code === 'ENGINE_CALL_NEWER')).toEqual([])
  })

  it("warns of 0.1.14's calls, its permissions and its client hooks when the engines ask for 0.1.13", async () => {
    const manifest = { engines: { songstress: '^0.1.13' }, permissions: { 'library.write': { reason: 'Mark them.' } }, hooks: { client: ['onNavigate'] } }
    const sources = {
      'server.ts': "import { songstress } from 'songstress/server'\nawait songstress.library.setFavorite([], true, { userId: 'a' })\nawait songstress.net.hmacSha256('k', 'b')\n",
      'client.ts': "import { songstress } from 'songstress/client'\nawait songstress.player.playSongs(['s1'])\nawait songstress.storage.files.list()\n",
    }
    const found = await newerThanEngines(await extension(sources), manifest)
    const calls = found.filter(({ code }) => code === 'ENGINE_CALL_NEWER')
    expect(calls.map(({ pointer, message }) => [pointer, message.split(':')[0]]).sort()).toEqual([
      ['src/client.ts:2', 'songstress.player.playSongs'],
      ['src/client.ts:3', 'songstress.storage.files.list'],
      ['src/server.ts:2', 'songstress.library.setFavorite'],
      ['src/server.ts:3', 'songstress.net.hmacSha256'],
    ])
    expect(found.filter(({ code }) => code !== 'ENGINE_CALL_NEWER').map(({ pointer }) => pointer).sort()).toEqual(['/hooks/client/0', '/permissions/library.write'])
  })

  it('warns of a component, a hook and a node vocabulary 3 added, each once at its first place; never of a type, the reader or a test', async () => {
    const manifest = { engines: { songstress: '^0.1.11' } }
    const sources = {
      'page.tsx': "import { readScreen, Stack, type UiNode, useState as useLocal } from 'songstress/ui'\nexport const page = () => <Stack />\n",
      'more.tsx': "import { Stack } from 'songstress/ui'\nimport * as ui from 'songstress/ui'\nexport const tabs = { type: 'tabs', tabs: [] }\nexport const box = ui.Box\nexport const list = { type: 'list' }\n",
      'page.test.tsx': "import { Canvas } from 'songstress/ui'\n",
    }
    const found = await newerThanEngines(await extension(sources), manifest)
    expect(found.map(({ code, pointer, message }) => [code, pointer, message.split(':')[0]])).toEqual([
      ['ENGINE_UI_NEWER', 'src/more.tsx:1', "songstress/ui's Stack"],
      ['ENGINE_UI_NEWER', 'src/more.tsx:3', 'A "tabs" node'],
      ['ENGINE_UI_NEWER', 'src/more.tsx:4', "songstress/ui's Box"],
      ['ENGINE_UI_NEWER', 'src/page.tsx:1', "songstress/ui's useState"],
    ])
    expect(found[0]!.message).toBe(`songstress/ui's Stack: hosts carry it out from API 0.1.12, and engines.songstress "^0.1.11" takes hosts from 0.1.11: ask for "^0.1.12".`)
    expect(await newerThanEngines(folder, { engines: { songstress: '^0.1.12' } })).toEqual([])
  })

  it('reads a node only in a file that draws interface, never in a comment, and every form of import', async () => {
    const manifest = { engines: { songstress: '^0.1.11' } }
    const sources = {
      'reducer.ts': "export const pick = { type: 'select' }\n",
      'page.ts': "import { songstress } from 'songstress/server'\n// { type: 'box' } is for later\n/* type: 'canvas' */\nsongstress.ui.pages.register('p', () => ({ type: 'detail', children: [{ type: 'table', columns: [], rows: [] }] }))\n",
      'kit.ts': "export { Grid } from 'songstress/ui'\nimport tools, * as ui from 'songstress/ui'\nexport const box = ui.Box\n",
    }
    const found = await newerThanEngines(await extension(sources), manifest)
    expect(found.map(({ pointer, message }) => [pointer, message.split(':')[0]])).toEqual([
      ['src/kit.ts:1', "songstress/ui's Grid"],
      ['src/kit.ts:3', "songstress/ui's Box"],
      ['src/page.ts:4', 'A "table" node'],
    ])
  })
})
