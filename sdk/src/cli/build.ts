// `songstress build`: each entry the manifest names under dist/ is built
// from its source under src/, when there is one (dist/server.js from
// src/server.ts, .tsx, .mts, .js, .jsx or .mjs), as one classic script with
// all it imports inside it: an IIFE bundle, what a sandbox runs (SPEC.md,
// section 1). An entry with no such source is left as the extension's own
// build wrote it. JSX compiles to songstress/ui's components with no
// tsconfig.json at all; a file's own `@jsxImportSource` (the server's,
// songstress/ui/server) wins. An in-app view (views[].inApp) is built into its
// one file too (views.ts). `import source from './example.tsx?raw'` is the
// file's text, as Vite reads it (API 0.1.17, raw.ts): the code a page shows
// is the file that runs, never typed twice.

import { access } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { isPlainPath } from '../paths.ts'
import { notInstalled, requireSdk } from './installed.ts'
import { readManifest } from './pack.ts'
import { type Built, type RawImport, rawRefusal, rawText } from './raw.ts'
import { type Made, madeViews, written } from './views.ts'

const SOURCES = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs']

/** What a build tells its author, as lines: nothing of it stopped the build. */
export const warned = (made: readonly Built[]): string[] => made.flatMap(({ path, told }) => (told ? [`warns ${path}: ${told}`] : []))

/** The entries and views built, each by its path in the package with the files it took as text. */
export async function build(folder: string): Promise<Built[]> {
  const manifest = await readManifest(folder)
  await requireSdk(folder)
  const made: Made[] = []
  for (const entry of [manifest.entry?.server, manifest.entry?.client]) {
    if (typeof entry !== 'string' || !entry.startsWith('dist/') || !entry.endsWith('.js')) continue
    // Read and written inside the folder alone, as a view is: check reads the manifest, build does not.
    if (!isPlainPath(entry)) throw new Error(`The entry ${entry} is no plain path inside the package.`)
    const source = await sourceOf(folder, entry)
    if (source === undefined) continue
    const raw: RawImport[] = []
    made.push({ path: entry, raw, text: await bundle(source, { cwd: folder, raw }) })
  }
  made.push(...(await madeViews(folder, manifest, bundle)))
  // Written once all of it built: a build that fails writes nothing, so the last good files stay, and `dev`'s watcher
  // hears no write of a failed round (which it would build again, and fail again, on and on).
  return written(folder, made)
}

async function sourceOf(folder: string, entry: string): Promise<string | undefined> {
  const stem = join(folder, 'src', entry.slice('dist/'.length, -'.js'.length))
  for (const extension of SOURCES) {
    const path = stem + extension
    if (await access(path).then(() => true, () => false)) return path
  }
  return undefined
}

/** One entry, bundled: rolldown, Vite 8's bundler, with the SDK's imports resolved as installed. Doc comments are
 * left out (the SDK's own, with their usage examples, are documentation, not code), and so are the bundler's
 * annotations (the pure marks a later bundler would read: a sandbox runs this file as it is, and they were 600
 * characters of every page built from components); licences stay. */
export async function bundle(
  input: string,
  options: { cwd?: string; alias?: Record<string, string>; format?: 'iife' | 'esm'; raw?: RawImport[] } = {},
): Promise<string> {
  const { rolldown } = await import('rolldown')
  const result = await rolldown({
    input,
    cwd: options.cwd,
    platform: 'neutral',
    logLevel: 'silent',
    resolve: options.alias ? { alias: options.alias } : undefined,
    transform: { jsx: { runtime: 'automatic', importSource: 'songstress/ui' } },
    // A `?raw` file is the extension's own, from the folder the bundle is made in (rolldown's cwd, as it resolves).
    plugins: [rawText(options.cwd ?? process.cwd(), options.raw ?? [])],
  })
  try {
    const format = options.format ?? 'iife'
    const { output } = await result.generate({ format, comments: { legal: true, annotation: false, jsdoc: false } })
    const [chunk] = output
    // A sandbox runs one script and has nothing else: an import the bundler could not resolve would be left as a
    // global no sandbox has. Never written; the build fails, naming each.
    const left = [...chunk.imports, ...chunk.dynamicImports]
    if (format === 'iife' && left.length > 0) throw new Error(unresolvedMessage(input, options.cwd, left))
    return chunk.code
  } catch (error) {
    throw rawRefusal(error) ?? error
  } finally {
    await result.close()
  }
}

/** Why a bundle was not written: the SDK not installed, or other imports that resolve nowhere. */
function unresolvedMessage(input: string, cwd: string | undefined, left: readonly string[]): string {
  const sdk = left.some((name) => name === 'songstress' || name.startsWith('songstress/'))
  if (sdk) return notInstalled(cwd ?? dirname(input))
  const where = cwd ? relative(cwd, input) : input
  return `${where} imports ${left.join(', ')}, which resolve${left.length === 1 ? 's' : ''} nowhere from it: install ${left.length === 1 ? 'it' : 'them'}, or leave ${left.length === 1 ? 'it' : 'them'} out. A sandbox runs one script and nothing else, so nothing is left out of the bundle.`
}
