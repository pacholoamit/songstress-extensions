import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { crc32 } from 'node:zlib'
import { afterEach, describe, expect, it } from 'vitest'
import { unzip } from '../test/unzip'
import { build } from './build.ts'
import { main } from './main.ts'
import { packageFiles, PackError } from './pack.ts'
import { zipArchive } from './zip.ts'

const MANIFEST = {
  manifestVersion: 1,
  id: 'acme.recorder',
  name: 'Recorder',
  version: '1.0.0',
  description: 'Keeps what it hears.',
  engines: { songstress: '^0.1.0' },
  icon: { path: 'assets/icon.png', width: 512, height: 512 },
  entry: { server: 'dist/server.js' },
  hooks: { server: ['onPlay'] },
  permissions: { 'listening.read': { reason: 'To hear what you play.' } },
}

const folders: string[] = []
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

/** An extension's folder with these files (a value of null: left out). */
function folderOf(files: Record<string, string | null>): string {
  const folder = mkdtempSync(join(tmpdir(), 'songstress-cli-'))
  folders.push(folder)
  const all: Record<string, string | null> = { 'songstress.json': JSON.stringify(MANIFEST), 'dist/server.js': 'void 0;', 'assets/icon.png': 'png', ...files }
  for (const [path, text] of Object.entries(all)) {
    if (text === null) continue
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  return folder
}

const bytes = (text: string) => new TextEncoder().encode(text)

/** The paths of what the build wrote. */
const builtPaths = async (folder: string) => (await build(folder)).map((built) => built.path)

describe('the archive', () => {
  it('stores each file, in the order of its path, the same bytes every time', () => {
    const files = [
      { path: 'songstress.json', data: bytes('{}') },
      { path: 'dist/server.js', data: bytes('void 0;') },
      { path: 'README.md', data: bytes('# hi') },
    ]
    const archive = zipArchive(files)
    expect(zipArchive([...files].reverse())).toEqual(archive)
    expect([...archive.subarray(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04])
    const entries = unzip(archive)
    expect(entries.map((e) => e.path)).toEqual(['README.md', 'dist/server.js', 'songstress.json'])
    for (const entry of entries) {
      expect(entry.method).toBe(0)
      expect(entry.crc).toBe(crc32(entry.data))
      expect(entry.madeBy >> 8).toBe(3)
      expect(entry.mode).toBe(0o100644)
      expect(entry.flags).toBe(0)
    }
    expect(new TextDecoder().decode(entries[1]!.data)).toBe('void 0;')
  })

  it('marks a name that is not ASCII as UTF-8', () => {
    const [entry] = unzip(zipArchive([{ path: 'café.md', data: bytes('x') }]))
    expect(entry!.path).toBe('café.md')
    expect(entry!.flags).toBe(1 << 11)
  })
})

describe('what a package holds', () => {
  it('is the manifest, every file it names and the documents at its root, nothing else', async () => {
    const folder = folderOf({
      'README.md': '# Recorder',
      LICENSE: 'MIT',
      'src/server.ts': 'export {}',
      'node_modules/left-pad/index.js': 'x',
      'package.json': '{}',
    })
    const files = await packageFiles(folder)
    expect(files.map((f) => f.path).sort()).toEqual(['LICENSE', 'README.md', 'assets/icon.png', 'dist/server.js', 'songstress.json'])
  })

  it("carries the package's own images, which its pages show", async () => {
    const assets = [{ path: 'assets/pet.webp', width: 192, height: 208 }]
    const folder = folderOf({
      'songstress.json': JSON.stringify({ ...MANIFEST, contributes: { assets } }),
      'assets/pet.webp': 'webp',
      'assets/unnamed.png': 'png',
    })
    expect((await packageFiles(folder)).map((f) => f.path).sort()).toEqual(['assets/icon.png', 'assets/pet.webp', 'dist/server.js', 'songstress.json'])
  })

  it('refuses a file the manifest names that is not there, outside the package, or a link', async () => {
    await expect(packageFiles(folderOf({ 'dist/server.js': null }))).rejects.toThrow(/Build it first/)
    const outside = folderOf({ 'songstress.json': JSON.stringify({ ...MANIFEST, entry: { server: '../server.js' } }) })
    await expect(packageFiles(outside)).rejects.toThrow(/not inside the package/)
    const linked = folderOf({ 'dist/server.js': null })
    mkdirSync(join(linked, 'dist'))
    symlinkSync('/etc/hosts', join(linked, 'dist/server.js'))
    await expect(packageFiles(linked)).rejects.toThrow(PackError)
  })
})

describe('the build', () => {
  it('bundles an entry from its source as one classic script, nothing left to import', async () => {
    const folder = folderOf({
      'src/server.ts': "import { said } from './said.ts'\nconsole.log(said)\n",
      'src/said.ts': "export const said: string = 'built from source'\n",
    })
    expect(await builtPaths(folder)).toEqual(['dist/server.js'])
    const code = readFileSync(join(folder, 'dist/server.js'), 'utf8')
    expect(code).toContain('built from source')
    expect(code).not.toMatch(/^\s*(import|export)\b/m)
  })

  // An entry is read and written inside the folder alone, as a view is: one that climbs out is refused.
  it('refuses an entry whose path climbs out of the folder, and writes nothing there', async () => {
    const folder = folderOf({ 'src/x.ts': "console.log('outside')\n" })
    const manifest = { ...MANIFEST, entry: { server: 'dist/../src/x.js' } }
    writeFileSync(join(folder, 'songstress.json'), JSON.stringify(manifest))
    await expect(build(folder)).rejects.toThrow('dist/../src/x.js')
    expect(existsSync(join(folder, 'src/x.js'))).toBe(false)
  })

  // A file's text, as Vite reads `?raw` (API 0.1.17): the code a page shows is the file that runs.
  it('builds a file imported with ?raw as its text, a .json too, never as its code', async () => {
    const example = "export const greet = (name: string) => `Hi ${name}`\n// #region shown\nconsole.log(greet('Ana'))\n"
    const folder = folderOf({
      'src/server.ts': "import shown from './lessons/example.tsx?raw'\nimport data from './piece.json?raw'\nconsole.log(shown, data)\n",
      'src/lessons/example.tsx': example,
      'src/piece.json': '{ "id": "welcome" }\n',
    })
    expect(await build(folder)).toEqual([{ path: 'dist/server.js', raw: [{ path: 'src/lessons/example.tsx', bytes: example.length }, { path: 'src/piece.json', bytes: 20 }] }])
    // Run as a sandbox runs it, its log the one thing it touches: each import is the file's own text.
    const logged: unknown[][] = []
    runInNewContext(readFileSync(join(folder, 'dist/server.js'), 'utf8'), { console: { log: (...args: unknown[]) => logged.push(args) } })
    expect(logged).toEqual([[example, '{ "id": "welcome" }\n']])
  })

  it('fails a ?raw import of a file that is not there, naming it', async () => {
    const folder = folderOf({ 'src/server.ts': "import gone from './gone.tsx?raw'\nconsole.log(gone)\n" })
    await expect(build(folder)).rejects.toThrow(/gone\.tsx\?raw/)
  })

  // Written once all of it built: the last good files stay, and `dev`'s watcher hears no write of a failed round
  // (which it would build again, and fail again, on and on).
  it('writes nothing when a later entry fails: the files of the last good build stay as they were', async () => {
    const folder = folderOf({
      'songstress.json': JSON.stringify({ ...MANIFEST, entry: { server: 'dist/server.js', client: 'dist/client.js' } }),
      'src/server.ts': "console.log('builds')\n",
      'src/client.ts': "import gone from './gone.md?raw'\nconsole.log(gone)\n",
    })
    await expect(build(folder)).rejects.toThrow(/gone\.md\?raw/)
    expect(readFileSync(join(folder, 'dist/server.js'), 'utf8')).toBe('void 0;')
    expect(existsSync(join(folder, 'dist/client.js'))).toBe(false)
  })

  it('leaves an entry with no source as the extension built it', async () => {
    const folder = folderOf({})
    expect(await builtPaths(folder)).toEqual([])
    expect(readFileSync(join(folder, 'dist/server.js'), 'utf8')).toBe('void 0;')
  })
})

/** A stand-in Songstress server: PocketBase's sign-in, the development push, the log. */
function standIn(answer: (pushed: number) => { status: number; body: unknown }) {
  const pushes: { type: string; auth: string; archive: Buffer }[] = []
  // Who waits for the push of each count, told as it arrives.
  const waiting: { count: number; arrived: (archive: Buffer) => void }[] = []
  let logged = false
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => {
      const reply = (status: number, body: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(body))
      }
      if (req.url === '/api/collections/users/auth-with-password') return reply(200, { token: 'session', record: { id: 'admin' } })
      if (req.url === '/api/songstress/extensions/v1/dev') {
        pushes.push({ type: String(req.headers['content-type']), auth: String(req.headers.authorization), archive: Buffer.concat(chunks) })
        const { status, body } = answer(pushes.length)
        reply(status, body)
        for (const wait of waiting.filter((one) => one.count === pushes.length)) wait.arrived(Buffer.concat(chunks))
        return
      }
      if (req.url?.startsWith('/api/songstress/extensions/v1/installs/acme.recorder/logs')) {
        const first = !logged
        logged = true
        return setTimeout(() => reply(200, { lines: first ? [{ seq: 1, level: 'info', text: 'hello from the host' }] : [] }), first ? 0 : 50)
      }
      reply(404, { message: 'Not Found' })
    })
  })
  /** The archive of the push of this count, once it has arrived. */
  const pushed = (count: number) =>
    new Promise<Buffer>((arrived) => (pushes.length >= count ? arrived(pushes[count - 1]!.archive) : waiting.push({ count, arrived })))
  return new Promise<{ url: string; pushes: typeof pushes; pushed: typeof pushed; close: () => void }>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo
      resolve({ url: `http://127.0.0.1:${port}`, pushes, pushed, close: () => server.close() })
    })
  })
}

/** The server entry an archive carries, as text. */
const serverEntry = (archive: Buffer) => new TextDecoder().decode(unzip(new Uint8Array(archive)).find((entry) => entry.path === 'dist/server.js')?.data)

/** Waits until `ok`, ten seconds at most; `nudge`, when given, is done again each second until then. */
const until = async (what: string, ok: () => boolean, nudge?: () => void) => {
  for (let i = 0; i < 400; i++) {
    if (ok()) return
    if (nudge && i % 40 === 0) nudge()
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  throw new Error(`never: ${what}`)
}

describe('songstress dev', () => {
  it('pushes the package as a development install, again when a file changes, and prints the log', { timeout: 30_000 }, async () => {
    const remote = await standIn(() => ({ status: 200, body: { id: 'acme.recorder', version: '1.0.0', status: '' } }))
    const folder = folderOf({})
    const lines: string[] = []
    const stop = new AbortController()
    const done = main(['dev', folder, '--server', remote.url, '--email', 'admin@example.com'], { SONGSTRESS_PASSWORD: 'pw' }, (line) => lines.push(line), stop.signal)
    try {
      await until('the first push', () => remote.pushes.length === 1)
      expect(remote.pushes[0]).toMatchObject({ type: 'application/zip', auth: 'session' })
      expect(unzip(new Uint8Array(remote.pushes[0]!.archive)).map((e) => e.path)).toEqual(['assets/icon.png', 'dist/server.js', 'songstress.json'])
      await until('the log printed', () => lines.some((line) => line.includes('hello from the host')))
      // A Mac's watcher starts on a thread of its own, so on a busy machine a change made as the log prints can come
      // before it watches. The same change is written again each second until it is pushed: a round whose package is
      // the one pushed already pushes nothing, so it is pushed once.
      await until('the push after a change', () => remote.pushes.length === 2, () => writeFileSync(join(folder, 'dist/server.js'), 'void 1;'))
      // The stand-in counts a push when it arrives; the command says so once it has read the answer, which on a
      // busy machine is after the count: stopping before then would cut that line off.
      await until('the push after a change said', () => lines.filter((line) => line.startsWith('pushed acme.recorder 1.0.0')).length === 2)
    } finally {
      stop.abort()
      remote.close()
    }
    expect(await done).toBe(0)
    expect(lines.filter((line) => line.startsWith('pushed acme.recorder 1.0.0'))).toHaveLength(2)
  })

  it('says what the server refused, with the manifest’s issues, and keeps going', { timeout: 30_000 }, async () => {
    const issue = { code: 'ID_RESERVED', pointer: '/id', message: 'The publisher is Songstress’s own.' }
    const remote = await standIn(() => ({ status: 422, body: { error: 'manifest-invalid', message: 'songstress.json does not pass', issues: [issue] } }))
    const lines: string[] = []
    const stop = new AbortController()
    const done = main(['dev', folderOf({}), '--server', remote.url], { SONGSTRESS_TOKEN: 'session' }, (line) => lines.push(line), stop.signal)
    try {
      await until('the refusal said', () => lines.some((line) => line.startsWith('refused (manifest-invalid):')))
    } finally {
      stop.abort()
      remote.close()
    }
    expect(await done).toBe(0)
    expect(lines.join('\n')).toContain('ID_RESERVED at /id: The publisher is Songstress’s own.')
  })

  // The watcher is live before the first build, so a file saved while the first round still runs (here, while its
  // push is answered) is built next, never lost: the test waits for each push to arrive, never for a time.
  it('builds and pushes again when a file it imports with ?raw changes, on the watcher’s event, during the first round too', { timeout: 30_000 }, async () => {
    const folder = folderOf({ 'dist/server.js': null, 'src/server.ts': "import lesson from './lesson.md?raw'\nconsole.log(lesson)\n", 'src/lesson.md': 'the first draft' })
    const remote = await standIn((count) => {
      if (count === 1) writeFileSync(join(folder, 'src/lesson.md'), 'the second draft')
      return { status: 200, body: { id: 'acme.recorder', version: '1.0.0', status: '' } }
    })
    const stop = new AbortController()
    const done = main(['dev', folder, '--server', remote.url], { SONGSTRESS_TOKEN: 'session' }, () => {}, stop.signal)
    try {
      expect(serverEntry(await remote.pushed(1))).toContain('the first draft')
      expect(serverEntry(await remote.pushed(2))).toContain('the second draft')
    } finally {
      stop.abort()
      remote.close()
    }
    expect(await done).toBe(0)
  })
})

describe('the command', () => {
  it('packs to the file named, and answers 2 to what it does not know', async () => {
    const folder = folderOf({})
    const out = join(folder, 'out.songstress')
    const lines: string[] = []
    const never = new AbortController().signal
    expect(await main(['pack', folder, '--out', out], {}, (line) => lines.push(line), never)).toBe(0)
    expect(unzip(new Uint8Array(readFileSync(out))).map((e) => e.path)).toContain('songstress.json')
    expect(await main(['frobnicate'], {}, (line) => lines.push(line), never)).toBe(2)
    expect(await main(['dev', folder], {}, (line) => lines.push(line), never)).toBe(1)
    expect(lines.at(-1)).toMatch(/--server/)
  })

  it('answers an option it does not know with the sentence, its help, and 2', async () => {
    const lines: string[] = []
    expect(await main(['pack', '--bogus'], {}, (line) => lines.push(line), new AbortController().signal)).toBe(2)
    expect(lines.join('\n')).toMatch(/Unknown option '--bogus'[\s\S]*songstress <command> \[folder\]/)
  })

  it('runs through a link to it, as a package\'s bin is reached', () => {
    const folder = mkdtempSync(join(tmpdir(), 'songstress-bin-'))
    folders.push(folder)
    const link = join(folder, 'songstress')
    symlinkSync(fileURLToPath(new URL('./main.ts', import.meta.url)), link)
    const run = spawnSync(process.execPath, [link, '--help'], { encoding: 'utf8' })
    expect(run.status).toBe(0)
    expect(run.stdout).toContain('songstress <command> [folder]')
  })
})

describe('a project whose dependencies are not installed', () => {
  // A repository cloned and not installed: the code imports songstress, and nothing resolves it from here.
  const CODE = "import { songstress } from 'songstress/server'\nsongstress.hooks.onPlay(() => undefined)\n"
  const fresh = () => folderOf({ 'src/server.ts': CODE, 'dist/server.js': null })
  const said = async (args: string[]) => {
    const lines: string[] = []
    const code = await main(args, {}, (line) => lines.push(line), new AbortController().signal)
    return { code, text: lines.join('\n') }
  }
  const NOT_INSTALLED = /songstress is not installed in .*: run npm install there/

  it.each([['build'], ['pack'], ['dev', '--server', 'http://127.0.0.1:9']])('is refused by %s, which says to install, and writes nothing', async (command, ...more) => {
    const folder = fresh()
    const { code, text } = await said([command, folder, ...more, ...(command === 'pack' ? ['--out', join(folder, 'out.songstress')] : [])])
    expect(code).toBe(1)
    expect(text).toMatch(NOT_INSTALLED)
    expect(existsSync(join(folder, 'dist/server.js'))).toBe(false)
    expect(existsSync(join(folder, 'out.songstress'))).toBe(false)
  })

  it('fails check, with the same words', async () => {
    const { code, text } = await said(['check', fresh()])
    expect(code).toBe(1)
    expect(text).toMatch(/SDK_NOT_INSTALLED \/: songstress is not installed in \.: run npm install there/)
  })

  it('reads code in .jsx as build does', async () => {
    const { code, text } = await said(['check', folderOf({ 'src/server.jsx': CODE, 'dist/server.js': null })])
    expect(code).toBe(1)
    expect(text).toMatch(/SDK_NOT_INSTALLED \/: songstress is not installed/)
  })

  // What the bundle drops, or never was code, imports nothing: an import of types only, a comment, a string.
  it('takes an import of types, a comment or a string that names it for no import', async () => {
    const source = [
      "import type { Song } from 'songstress'",
      "import { type Play } from 'songstress/server'",
      "export type { Disposable } from 'songstress'",
      "// import { songstress } from 'songstress/server'",
      "/* const ui = await import('songstress/ui') */",
      'const said: string = "import { songstress } from \'songstress/server\'"',
      'export const named = (song: Song, play?: Play) => `${said} ${song.title} ${play?.userId ?? ""}`',
      '',
    ].join('\n')
    const folder = folderOf({ 'src/server.ts': source, 'dist/server.js': null })
    expect((await said(['check', folder])).text).not.toMatch(NOT_INSTALLED)
    expect(await said(['build', folder])).toEqual({ code: 0, text: 'built dist/server.js' })
  })

  it('takes a re-export or a dynamic import of it for an import', async () => {
    for (const source of ["export { songstress } from 'songstress/server'\n", "export const later = () => import('songstress/server')\n"]) {
      const { code, text } = await said(['check', folderOf({ 'src/server.ts': source, 'dist/server.js': null })])
      expect(code).toBe(1)
      expect(text).toMatch(/SDK_NOT_INSTALLED/)
    }
  })

  // A test is no part of the bundle: what it alone imports holds neither the check nor the build up.
  it('passes check for code whose tests alone import it, as build builds it', async () => {
    const folder = folderOf({ 'src/server.ts': 'console.log(1)\n', 'src/server.test.ts': "import { createMockHost } from 'songstress/testing'\ncreateMockHost()\n", 'dist/server.js': null })
    expect((await said(['check', folder])).text).not.toMatch(/SDK_NOT_INSTALLED/)
  })

  it('builds code whose tests alone import it', async () => {
    const folder = folderOf({ 'src/server.ts': 'console.log(1)\n', 'src/server.test.ts': "import { createMockHost } from 'songstress/testing'\ncreateMockHost()\n", 'dist/server.js': null })
    expect(await said(['build', folder])).toEqual({ code: 0, text: 'built dist/server.js' })
  })

  it('never writes a bundle that leaves an import out: any that resolves nowhere fails the build, by name', async () => {
    const folder = folderOf({ 'src/server.ts': `${CODE}import pad from 'left-pad-nowhere'\nconsole.log(pad)\n`, 'dist/server.js': null })
    mkdirSync(join(folder, 'node_modules'))
    symlinkSync(fileURLToPath(new URL('../../', import.meta.url)), join(folder, 'node_modules/songstress'))
    const { code, text } = await said(['build', folder])
    expect(code).toBe(1)
    expect(text).toBe('src/server.ts imports left-pad-nowhere, which resolves nowhere from it: install it, or leave it out. A sandbox runs one script and nothing else, so nothing is left out of the bundle.')
    expect(existsSync(join(folder, 'dist/server.js'))).toBe(false)
    // Installed, it builds: the same code with the SDK and nothing missing.
    writeFileSync(join(folder, 'src/server.ts'), CODE)
    expect(await said(['build', folder])).toEqual({ code: 0, text: 'built dist/server.js' })
  })
})
