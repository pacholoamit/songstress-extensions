import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { afterEach, describe, expect, it } from 'vitest'
import { build } from './build.ts'
import { main } from './main.ts'

// `import text from './lesson.md?raw'` (API 0.1.17): a file of the extension's own, in its bundle as its text. The
// string is the one Vitest hands an author's test for the same import, in every entry the build makes; the file is
// the extension's own and UTF-8; and a cap a server holds the package to names what `?raw` brought in.

const TEXTS = fileURLToPath(new URL('../../testdata/raw/', import.meta.url))
const NAMES = readdirSync(TEXTS).sort()

const MANIFEST = {
  manifestVersion: 1,
  id: 'acme.texts',
  name: 'Texts',
  version: '1.0.0',
  description: 'Shows its own files.',
  engines: { songstress: '^0.1.17' },
  icon: { path: 'assets/icon.png', width: 512, height: 512 },
  entry: { server: 'dist/server.js', client: 'dist/client.js' },
  contributes: { views: [{ id: 'page', title: 'Page', path: 'dist/views/page.html', inApp: true }] },
}

const made: string[] = []
afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true })
})

/** A folder of its own, with these files in it (a path from it, and the text or the bytes). */
function folderWith(files: Record<string, string | Uint8Array>): string {
  const root = mkdtempSync(join(tmpdir(), 'songstress-raw-'))
  made.push(root)
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), data)
  }
  return root
}

/** An extension's folder: its manifest, its icon, and these files. */
const extension = (files: Record<string, string | Uint8Array>) =>
  folderWith({ 'songstress.json': JSON.stringify(MANIFEST), 'assets/icon.png': 'png', ...files })

/** Code that logs, in one line, each file of testdata/raw it imports with `?raw` from `from`. */
const logsEach = (from: string) =>
  `${NAMES.map((name, at) => `import text${at} from '${from}${name}?raw'`).join('\n')}\nconsole.log(${NAMES.map((_, at) => `text${at}`).join(', ')})\n`

/** What a built script logs, run as a sandbox runs it: its one line, as the values it was handed. */
function logged(code: string): unknown[] {
  const lines: unknown[][] = []
  runInNewContext(code, { console: { log: (...values: unknown[]) => lines.push(values) } })
  return lines[0] ?? []
}

/** The code of a built view: its `<script type="songstress/view">`. */
const viewCode = (html: string) => /<script type="songstress\/view">\n([\s\S]*?)\n<\/script>/.exec(html)?.[1] ?? ''

/** The control characters a server refuses in a package's text: any below a space but tab, line feed, form feed and
 * carriage return (apps/pocketbase/internal/extensions/package.go, textProblem). */
const controlsIn = (text: string) => [...text].filter((char) => char < ' ' && !'\t\n\f\r'.includes(char))

describe('a file imported with ?raw', () => {
  it('is its text in a server, a client and a view entry, as Vitest reads it for a test, and each built file is text a server takes', async () => {
    // As an author's test is handed it: Vite's own `?raw`, which Vitest runs.
    const asTests = await Promise.all(NAMES.map(async (name) => ((await import(`../../testdata/raw/${name}?raw`)) as { default: string }).default))
    expect(asTests).toEqual(NAMES.map((name) => readFileSync(join(TEXTS, name), 'utf8')))
    const texts = Object.fromEntries(NAMES.map((name, at) => [name, asTests[at]]))
    expect(texts['bom.txt']!.startsWith(String.fromCodePoint(0xfeff))).toBe(true)
    expect(texts['crlf.md']).toContain('\r\n')
    expect(texts['empty.txt']).toBe('')
    expect(texts['accents.txt']).toContain('日本語')
    // What the built files must hold escaped: two ESCs, a NUL and a vertical tab.
    expect(controlsIn(texts['control.log']!).length).toBe(4)
    const files = Object.fromEntries(NAMES.map((name) => [`src/texts/${name}`, readFileSync(join(TEXTS, name))]))
    const folder = extension({
      ...files,
      'src/server.ts': logsEach('./texts/'),
      'src/client.ts': logsEach('./texts/'),
      'src/views/page.html': '<p id="out"></p>',
      'src/views/page.ts': logsEach('../texts/'),
    })
    const taken = NAMES.map((name) => ({ path: `src/texts/${name}`, bytes: readFileSync(join(TEXTS, name)).byteLength }))
    expect(await build(folder)).toEqual(['dist/server.js', 'dist/client.js', 'dist/views/page.html'].map((path) => ({ path, raw: taken })))
    const built = ['dist/server.js', 'dist/client.js', 'dist/views/page.html'].map((path) => readFileSync(join(folder, path), 'utf8'))
    expect(logged(built[0]!)).toEqual(asTests)
    expect(logged(built[1]!)).toEqual(asTests)
    expect(logged(viewCode(built[2]!))).toEqual(asTests)
    for (const file of built) expect(controlsIn(file)).toEqual([])
  })

  it("reaches a dependency's file by its package's name, in the folder's node_modules or a workspace's above it", async () => {
    const notes = '# Notes\r\nof a dependency\n'
    const dependency = { 'package.json': '{ "name": "notes-pkg", "version": "1.0.0" }', 'notes.md': notes }
    const server = "import notes from 'notes-pkg/notes.md?raw'\nconsole.log(notes)\n"
    const own = extension({ 'src/server.ts': server, ...prefixed('node_modules/notes-pkg/', dependency) })
    const workspace = folderWith({ ...prefixed('node_modules/notes-pkg/', dependency), 'acme.texts/songstress.json': JSON.stringify(MANIFEST), 'acme.texts/src/server.ts': server })
    for (const folder of [own, join(workspace, 'acme.texts')]) {
      await build(folder)
      expect(logged(readFileSync(join(folder, 'dist/server.js'), 'utf8'))).toEqual([notes])
    }
  })

  it("refuses a file outside the extension's folder, by a path or by a link, naming it and saying why", async () => {
    const root = folderWith({ 'outside.txt': 'not the package’s', 'acme.texts/songstress.json': JSON.stringify(MANIFEST) })
    const folder = join(root, 'acme.texts')
    mkdirSync(join(folder, 'src'))
    symlinkSync(join(root, 'outside.txt'), join(folder, 'src/linked.txt'))
    for (const source of ['../../outside.txt', './linked.txt']) {
      writeFileSync(join(folder, 'src/server.ts'), `import text from '${source}?raw'\nconsole.log(text)\n`)
      const refused = await build(folder).then(() => undefined, (error: unknown) => error)
      expect(refused).toBeInstanceOf(Error)
      const said = (refused as Error).message
      expect(said).toContain(`src/server.ts imports ${source}?raw`)
      expect(said).toContain('outside.txt')
      expect(said).toContain("outside the extension's folder: a build must not depend on what is outside the package")
      expect(said).not.toContain('[plugin')
      expect(existsSync(join(folder, 'dist/server.js'))).toBe(false)
    }
  })

  it('refuses a file that is not UTF-8 text, naming it and saying to ship it as an asset instead', async () => {
    const folder = extension({ 'src/server.ts': "import data from './cover.bin?raw'\nconsole.log(data)\n", 'src/cover.bin': new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, 0x00]) })
    const refused = await build(folder).then(() => undefined, (error: unknown) => error)
    expect(refused).toBeInstanceOf(Error)
    expect((refused as Error).message).toMatch(/^src\/cover\.bin is not UTF-8 text.*ship it as an asset instead/)
    expect(existsSync(join(folder, 'dist/server.js'))).toBe(false)
  })
})

/** Each path of files under a folder's path. */
const prefixed = (folder: string, files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([path, text]) => [`${folder}${path}`, text]))

/** What `songstress pack` says of a folder, and its exit code. */
async function packed(folder: string): Promise<{ code: number; said: string }> {
  const lines: string[] = []
  const code = await main(['pack', folder, '--out', join(folder, 'out.songstress')], {}, (line) => lines.push(line), new AbortController().signal)
  return { code, said: lines.join('\n') }
}

// A server's caps on a package are its own (SPEC.md, section 3): what `?raw` brings in counts as any byte does, and
// what passes one is named, largest first.
describe('the caps, with what ?raw brought in', () => {
  it('refuses an entry over the 16 MiB a server takes of a file, naming the largest files it imports with ?raw', async () => {
    const folder = extension({
      'songstress.json': JSON.stringify({ ...MANIFEST, entry: { server: 'dist/server.js' }, contributes: {} }),
      'src/server.ts': "import big from './texts/big.txt?raw'\nimport small from './texts/small.txt?raw'\nconsole.log(big, small)\n",
      'src/texts/big.txt': 'a'.repeat(17_000_000),
      'src/texts/small.txt': 'tiny',
    })
    const { code, said } = await packed(folder)
    expect(code).toBe(1)
    expect(said).toMatch(/^dist\/server\.js is \d+ bytes, and a server takes a file of 16 MiB at most \(unpacked-too-large\)/)
    expect(said).toContain('src/texts/big.txt (17000000 bytes), src/texts/small.txt (4 bytes)')
    expect(existsSync(join(folder, 'out.songstress'))).toBe(false)
  })

  it('refuses a package over the 32 MiB a server takes, naming its largest files and the ?raw imports in them', async () => {
    const lesson = "import lesson from './texts/lesson.txt?raw'\nconsole.log(lesson)\n"
    const folder = extension({
      'songstress.json': JSON.stringify({ ...MANIFEST, contributes: {} }),
      'src/server.ts': lesson,
      'src/client.ts': lesson,
      'src/texts/lesson.txt': 'a'.repeat(16_000_000),
      'README.md': `# Texts\n${'b'.repeat(2_000_000)}`,
    })
    const { code, said } = await packed(folder)
    expect(code).toBe(1)
    expect(said).toMatch(/^The package is \d+ bytes, and a server takes 32 MiB at most \(archive-too-large\)/)
    expect(said).toMatch(/dist\/(client|server)\.js \(\d+ bytes\), dist\/(client|server)\.js \(\d+ bytes\), README\.md \(2000008 bytes\)/)
    expect(said).toContain('src/texts/lesson.txt (16000000 bytes, in dist/client.js and dist/server.js)')
    expect(said).toContain('in each entry that imports it')
  })

  it('names what ?raw brought into a view over the 8 MiB an in-app view is', { timeout: 30_000 }, async () => {
    const folder = extension({
      'songstress.json': JSON.stringify({ ...MANIFEST, entry: {} }),
      'src/views/page.html': '<p id="out"></p>',
      'src/views/page.ts': "import big from '../texts/big.txt?raw'\nconsole.log(big)\n",
      'src/texts/big.txt': 'a'.repeat(9_000_000),
    })
    await expect(build(folder)).rejects.toThrow(/^The view page is \d+ bytes built, and an in-app view is 8 MiB at most.*src\/texts\/big\.txt \(9000000 bytes\)/)
  })
})
