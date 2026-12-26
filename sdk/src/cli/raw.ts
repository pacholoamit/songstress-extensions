// `import text from './lesson.md?raw'` (API 0.1.17): a file of the extension's
// own, in its bundle as its text, a string, the default export, as Vite reads
// it, so a test Vitest runs is handed the same string. The file is found as
// any import is (one that is not there fails the build, by name) and held to
// what protects the package, nothing more: it is the extension's own, inside
// its folder once links are followed (or a dependency's, reached as a
// dependency's code is), since a build must not depend on what is outside the
// package; and it is UTF-8 text, kept as it is, a byte-order mark and CR LF
// line ends too. No list of kinds of file and no cap of its own: what a bundle
// took is noted, so a cap of the package's that it passes names it (pack.ts,
// views.ts).

import { readFile, realpath } from 'node:fs/promises'
import { isAbsolute, relative, sep } from 'node:path'
import type { Plugin } from 'rolldown'

/** What marks an import as a file's text. */
const RAW = '?raw'

/** One file a bundle took as text: its path from the extension's folder, and its size. */
export interface RawImport {
  readonly path: string
  readonly bytes: number
}

/** One file the build wrote: its path in the package, the files it took as text, and what its author is told of it,
 * which stops nothing. */
export interface Built {
  readonly path: string
  readonly raw: readonly RawImport[]
  readonly told?: string
}

/** Why the build took no file for a `?raw` import. */
class Refused extends Error {
  override readonly name = 'RawRefused'
}

/** The refusal a bundler's error carries, when it is one of these: said as it is, not inside the bundler's words. */
export const rawRefusal = (error: unknown): Error | undefined =>
  ((error as { errors?: unknown[] } | null)?.errors ?? []).find((one): one is Refused => one instanceof Refused)

/** UTF-8, nothing else taken, and a byte-order mark kept as Vite keeps it. */
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

/** A path from the folder, with forward slashes, as a package names one. */
const fromFolder = (root: string, file: string) => relative(root, file).split(sep).join('/')

/** Whether a path from the folder stays inside it. */
const stays = (path: string) => path !== '' && path !== '..' && !path.startsWith('../') && !isAbsolute(path)

/** An import by a package's name, as a dependency is reached: no path, no `#` import, no protocol. */
const byPackageName = (source: string) => !/^[./#]/.test(source) && !isAbsolute(source) && !source.includes(':')

const inNodeModules = (path: string) => path.split(sep).includes('node_modules')

/** Whether a file is the extension's own: inside its folder, or a dependency's (in a workspace, installed above
 * the folder), reached by its package's name or from the dependency's own code. */
function owned(root: string, file: string, source: string, importer: string | undefined): boolean {
  if (stays(fromFolder(root, file))) return true
  return inNodeModules(file) && (byPackageName(source) || (importer !== undefined && inNodeModules(importer)))
}

/** The `?raw` plugin of one bundle of the extension in `folder`; each file it takes is added to `taken`. */
export function rawText(folder: string, taken: RawImport[]): Plugin {
  let root: Promise<string> | undefined
  const rootOf = () => (root ??= realpath(folder).catch(() => folder))
  return {
    name: 'songstress:raw',
    async resolveId(source, importer) {
      if (!source.endsWith(RAW)) return null
      const found = await this.resolve(source.slice(0, -RAW.length), importer, { skipSelf: true })
      if (!found || found.external) return null
      const file = await realpath(found.id).catch(() => found.id)
      const base = await rootOf()
      if (owned(base, file, source, importer)) return `${file}${RAW}`
      const who = importer === undefined ? 'The build' : fromFolder(base, importer)
      throw new Refused(
        `${who} imports ${source}, and ${file} is outside the extension's folder: a build must not depend on what is outside the package. Move the file into the folder, or copy it in, and import it from there.`,
      )
    },
    async load(id) {
      if (!id.endsWith(RAW)) return null
      const file = id.slice(0, -RAW.length)
      const data = await readFile(file)
      const path = fromFolder(await rootOf(), file)
      let text: string
      try {
        text = utf8.decode(data)
      } catch {
        throw new Refused(`${path} is not UTF-8 text, and ?raw brings a file in as text: ship it as an asset instead (contributes.assets, an image its pages show by path), or save it as UTF-8 if it is text.`)
      }
      // In the order of their paths, whichever was read first: the bundler reads them at once.
      taken.push({ path, bytes: data.byteLength })
      taken.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
      return { code: `export default ${JSON.stringify(text)}`, moduleType: 'js' }
    },
  }
}

/** How many of what `?raw` brought in a message names. */
const NAMED = 5

/** Paths in a sentence: `a`, `a and b`, `a, b and c`. */
const listed = (paths: readonly string[]) => (paths.length < 2 ? paths.join('') : `${paths.slice(0, -1).join(', ')} and ${paths.at(-1)}`)

/** What `?raw` brought into the built files a cap was passed by, the largest first, as a sentence to add to the
 * cap's: each file once, with the files it is in when it is in more than one, and how to keep one copy then. "" when
 * they brought in none. */
export function broughtIn(built: readonly Built[]): string {
  const files = new Map<string, { bytes: number; in: string[] }>()
  for (const one of built) {
    for (const { path, bytes } of one.raw) {
      const seen = files.get(path) ?? { bytes, in: [] }
      seen.in.push(one.path)
      files.set(path, seen)
    }
  }
  if (files.size === 0) return ''
  const largest = [...files].sort(([, a], [, b]) => b.bytes - a.bytes).slice(0, NAMED)
  const named = largest.map(([path, { bytes, in: within }]) => (within.length > 1 ? `${path} (${bytes} bytes, in ${listed([...within].sort())})` : `${path} (${bytes} bytes)`))
  const shared = largest.some(([, { in: within }]) => within.length > 1)
  const keepOne = shared ? ' A file is in each entry that imports it: to keep one copy, import it in the server entry alone and hand the page what it shows, through a command or its render.' : ''
  return ` What ?raw brought in, the largest first: ${named.join(', ')}.${keepOne}`
}
