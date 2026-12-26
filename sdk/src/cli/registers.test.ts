import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { API_PERMISSIONS } from '../host'
import { registersUnasked } from './registers.ts'

// songstress check's warning of a register the code makes as its entry loads
// for a permission songstress.json does not ask for: the server throws it
// then (engine/bridge.go, refuseGrant), an app never tells such a hook
// (testdata/data/refused-registers.json). A guarded register is never
// warned of.

const root = mkdtempSync(join(tmpdir(), 'songstress-registers-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

let made = 0
/** An extension holding `server.ts` (and `client.ts`, when given). */
function extension(server: string, client?: string): string {
  made += 1
  const folder = join(root, `ext-${made}`)
  mkdirSync(join(folder, 'src'), { recursive: true })
  writeFileSync(join(folder, 'src', 'server.ts'), server)
  if (client !== undefined) writeFileSync(join(folder, 'src', 'client.ts'), client)
  return folder
}

const asking = (...names: string[]) => ({ permissions: Object.fromEntries(names.map((name) => [name, { reason: 'To show how.' }])) })
const SERVER = "import { songstress } from 'songstress/server'\n"
const pointers = async (folder: string, manifest: object) => (await registersUnasked(folder, manifest)).map(({ code, pointer }) => `${code} ${pointer}`)

describe('a register the entry makes as it loads, for a permission songstress.json does not ask for', () => {
  it('is warned of where the code makes it, in the server’s words', async () => {
    const folder = extension(`${SERVER}\nsongstress.jobs.register('sync', async () => undefined)\nawait songstress.hooks.onPlay(() => undefined)\n`)
    const found = await registersUnasked(folder, asking('storage'))
    expect(found.map(({ pointer }) => pointer)).toEqual(['src/server.ts:3', 'src/server.ts:4'])
    expect(found[0]?.code).toBe('REGISTER_UNASKED')
    expect(found[0]?.message).toBe(
      'jobs.register needs the jobs permission, which songstress.json does not ask for: add "jobs" to its permissions. The server throws this as the entry loads, and nothing of its server side runs.',
    )
    expect(found[1]?.message).toContain('hooks.onPlay needs the listening.read permission')
  })

  it('is not, once the manifest asks for the permission, whether or not the admin grants it', async () => {
    const folder = extension(`${SERVER}songstress.jobs.register('sync', async () => undefined)\n`)
    expect(await registersUnasked(folder, asking('jobs'))).toEqual([])
  })

  it('is not, for a register that might not run: guarded, in a function, behind a condition', async () => {
    const guarded = [
      "try {\n  songstress.jobs.register('a', () => undefined)\n} catch {}",
      "if (ready) songstress.jobs.register('b', () => undefined)",
      "whereGranted('jobs', () => songstress.jobs.register('c', () => undefined))",
      "export function start() {\n  songstress.routes.register('d', () => ({ status: 200 }))\n}",
      "const e = ready ? songstress.jobs.register('e', () => undefined) : undefined",
      "const f = ready && songstress.jobs.register('f', () => undefined)",
      "kept ||= songstress.jobs.register('g', () => undefined)",
      "songstress.jobs?.register('h', () => undefined)",
      "for (const id of ids) songstress.jobs.register(id, () => undefined)",
    ]
    const folder = extension(`${SERVER}declare const ready: boolean, ids: string[], whereGranted: (p: string, f: () => unknown) => void\nlet kept: unknown\n${guarded.join('\n')}\n`)
    expect(await pointers(folder, asking())).toEqual([])
  })

  it('is warned of through the chains that run at once: an import renamed, an export, a value kept, a cast', async () => {
    const code = [
      "import { songstress as sdk } from 'songstress/server'",
      "export const job = sdk.jobs.register('a', () => undefined)",
      "const kept = [sdk.routes.register('b', () => ({ status: 200 }))]",
      "const lyrics = (sdk.providers.lyrics.register('c', { find: () => ({ status: 'none' }) }) as unknown)!",
      "void kept, lyrics",
    ]
    expect(await pointers(extension(`${code.join('\n')}\n`), asking())).toEqual(['REGISTER_UNASKED src/server.ts:2', 'REGISTER_UNASKED src/server.ts:3', 'REGISTER_UNASKED src/server.ts:4'])
  })

  it('is not, for what is no such register: a comment, a string, another object’s, a songstress not the SDK’s', async () => {
    const code = [
      "import { songstress as client } from 'songstress/client'",
      "import { songstress } from './mine'",
      "// songstress.jobs.register('a', () => undefined)",
      "const said = \"songstress.jobs.register('b')\"",
      "mine.jobs.register('c', () => undefined)",
      "songstress.jobs.register('d', () => undefined)",
      "client.commands.register('e', () => undefined)",
      "declare const mine: { jobs: { register: (id: string, f: () => unknown) => void } }",
      'void said',
    ]
    expect(await pointers(extension(`${code.join('\n')}\n`), asking())).toEqual([])
  })

  it('in client code, a hook that hears the member: an app never tells it', async () => {
    const folder = extension(SERVER, "import { songstress } from 'songstress/client'\nsongstress.hooks.onTrackChange(() => undefined)\nsongstress.hooks.onVisibilityChange(() => undefined)\n")
    const found = await registersUnasked(folder, asking())
    expect(found.map(({ pointer }) => pointer)).toEqual(['src/client.ts:2'])
    expect(found[0]?.message).toBe(
      'hooks.onTrackChange needs the listening.read permission, which songstress.json does not ask for: add "listening.read" to its permissions. An app never tells it.',
    )
  })

  it('knows every register of the API that needs a permission, on each side, and the permission (src/host.ts)', async () => {
    for (const side of ['server', 'client'] as const) {
      const needing = Object.entries(API_PERMISSIONS[side]).filter(([member, needs]) => needs !== null && needs !== 'network' && (member.startsWith('hooks.') || member.endsWith('.register')))
      expect(needing.length).toBeGreaterThan(0)
      const lines = needing.map(([member]) => `songstress.${member}('x', () => undefined)`)
      const code = `import { songstress } from 'songstress/${side}'\n${lines.join('\n')}\n`
      const folder = side === 'server' ? extension(code) : extension(SERVER, code)
      const found = await registersUnasked(folder, asking())
      expect(found.map(({ message }) => message.slice(0, message.indexOf(','))), side).toEqual(needing.map(([member, needs]) => `${member} needs the ${needs} permission`))
    }
  })
})
