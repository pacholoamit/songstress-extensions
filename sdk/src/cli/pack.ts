// What a package holds, taken from an extension's folder: songstress.json,
// every file it names (the entries, the images, the theme files, the views,
// the assets),
// and the documents at its root (README, LICENSE, NOTICE, CHANGELOG and the
// like). Nothing else: no source, no node_modules, no lockfile. The server
// checks the manifest and every file (SPEC.md, sections 3 and 12); this
// reads the manifest only for the paths it names, and refuses a path that
// leaves the folder or a file that is a link, as the server would, and a
// package larger than a server takes, naming what made it so.

import { lstat, readdir, readFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { broughtIn, type Built } from './raw.ts'
import { type PackedFile, zipArchive } from './zip.ts'

const MANIFEST = 'songstress.json'
export const ARCHIVE_SUFFIX = '.songstress'

const DOCS = ['LICENSE', 'LICENCE', 'NOTICE', 'COPYING', 'README', 'CHANGELOG', 'AUTHORS']

/** A path the manifest names, read loosely: the server holds it to the schema. */
interface Named {
  readonly path?: unknown
}

/** The parts of a manifest that name files. */
export interface Manifest {
  readonly id?: unknown
  readonly version?: unknown
  readonly entry?: { readonly server?: unknown; readonly client?: unknown }
  readonly icon?: Named
  readonly banner?: Named
  readonly screenshots?: readonly Named[]
  readonly contributes?: { readonly themes?: readonly Named[]; readonly views?: readonly Named[]; readonly assets?: readonly Named[] }
}

/** Why a package could not be made: a sentence for the person making it. */
export class PackError extends Error {
  override readonly name = 'PackError'
}

export async function readManifest(folder: string): Promise<Manifest> {
  const text = await readFile(join(folder, MANIFEST), 'utf8').catch(() => {
    throw new PackError(`There is no ${MANIFEST} in ${folder}.`)
  })
  try {
    return JSON.parse(text) as Manifest
  } catch {
    throw new PackError(`${MANIFEST} is not JSON.`)
  }
}

const text = (value: unknown): string[] => (typeof value === 'string' && value !== '' ? [value] : [])

/** The paths of the files the manifest names. */
function namedPaths(manifest: Manifest): string[] {
  const paths = (list: readonly Named[] | undefined) => (Array.isArray(list) ? list.flatMap((item) => text(item?.path)) : [])
  return [
    ...text(manifest.entry?.server),
    ...text(manifest.entry?.client),
    ...text(manifest.icon?.path),
    ...text(manifest.banner?.path),
    ...paths(manifest.screenshots),
    ...paths(manifest.contributes?.themes),
    ...paths(manifest.contributes?.views),
    ...paths(manifest.contributes?.assets),
  ]
}

const isDoc = (name: string) => DOCS.includes(name.toUpperCase().replace(/\.(MD|TXT)$/, ''))

/** The package's files, each read from inside the folder. */
export async function packageFiles(folder: string): Promise<PackedFile[]> {
  const manifest = await readManifest(folder)
  const root = await readdir(folder, { withFileTypes: true })
  const docs = root.filter((entry) => entry.isFile() && isDoc(entry.name)).map((entry) => entry.name)
  const paths = [...new Set([MANIFEST, ...namedPaths(manifest), ...docs])]
  return Promise.all(paths.map(async (path) => ({ path, data: await readInside(folder, path) })))
}

async function readInside(folder: string, path: string): Promise<Uint8Array> {
  const base = resolve(folder)
  const full = resolve(base, path)
  const inside = relative(base, full)
  if (inside === '' || inside.startsWith('..') || isAbsolute(inside)) {
    throw new PackError(`The manifest names ${JSON.stringify(path)}, which is not inside the package.`)
  }
  const info = await lstat(full).catch(() => {
    throw new PackError(`The manifest names ${JSON.stringify(path)}, which is not there. Build it first?`)
  })
  if (!info.isFile()) {
    throw new PackError(`${JSON.stringify(path)} is not a file (a link or a folder): a package holds files only.`)
  }
  return new Uint8Array(await readFile(full))
}

/** The archive's file name: <id>-<version>.songstress. */
function archiveName(manifest: Manifest): string {
  const id = typeof manifest.id === 'string' ? manifest.id : 'extension'
  const version = typeof manifest.version === 'string' ? manifest.version : '0.0.0'
  return `${id}-${version}${ARCHIVE_SUFFIX}`
}

/** What a server takes (SPEC.md, section 3; apps/pocketbase/internal/extensions/archive.go): a file of 16 MiB at
 * most, an entry as any other, and an archive of 32 MiB, which an archive of stored files reaches before the 64 MiB
 * it may unpack to. */
const FILE_CAP = 16 << 20
const ARCHIVE_CAP = 32 << 20

/** How many of the largest files a message names. */
const LARGEST = 3

/** Why a server would refuse the package for its size, naming the largest files and what `?raw` brought into
 * them (`built`, as the build says); null when it takes it. */
function tooLarge(files: readonly PackedFile[], archiveBytes: number, built: readonly Built[]): string | null {
  const into = (paths: readonly string[]) => broughtIn(built.filter((one) => paths.includes(one.path)))
  const heavy = files.find((file) => file.data.byteLength > FILE_CAP)
  if (heavy) return `${heavy.path} is ${heavy.data.byteLength} bytes, and a server takes a file of 16 MiB at most (unpacked-too-large).${into([heavy.path])}`
  if (archiveBytes <= ARCHIVE_CAP) return null
  const largest = [...files].sort((a, b) => b.data.byteLength - a.data.byteLength).slice(0, LARGEST)
  const named = largest.map((file) => `${file.path} (${file.data.byteLength} bytes)`).join(', ')
  return `The package is ${archiveBytes} bytes, and a server takes 32 MiB at most (archive-too-large). Its largest files: ${named}.${into(largest.map((file) => file.path))}`
}

/** The package in folder, as its archive; refused when a server would refuse it for its size, naming what
 * `?raw` brought into its largest files when `built` says (what `build` answered). */
export async function pack(folder: string, built: readonly Built[] = []): Promise<{ name: string; archive: Uint8Array }> {
  const manifest = await readManifest(folder)
  const files = await packageFiles(folder)
  const archive = zipArchive(files)
  const refused = tooLarge(files, archive.byteLength, built)
  if (refused !== null) throw new PackError(refused)
  return { name: archiveName(manifest), archive }
}
