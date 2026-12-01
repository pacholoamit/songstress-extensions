// Whether an extension's own code can be built where it is: the `songstress`
// its code imports must resolve from the extension's folder, as its build
// resolves it. Without it (a repository cloned and not installed), a bundler
// would leave `songstress/server` out as a global the sandbox never has, and
// the package would fail on the server ("songstress_server is not defined").
// build, pack, dev and check refuse first, and say what to run.

import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { parseSync } from 'rolldown/utils'

/** A source the build takes (build.ts's SOURCES), and the modules beside it. */
const SOURCE = /\.(?:[cm]?[jt]s|[jt]sx)$/
const TEST = /\.(?:test|spec)\./

/** The extension's own code: every source under src/, its tests too unless `tests` is false. */
export async function sourcesOf(folder: string, tests = true): Promise<string[]> {
  const src = join(folder, 'src')
  const names = await readdir(src, { recursive: true }).catch(() => [] as string[])
  return names
    .filter((name) => SOURCE.test(name) && (tests || !TEST.test(name)))
    .map((name) => join(src, name))
    .sort()
}

/** `songstress` or one of its entries, as a module's name. */
const SDK = /^songstress(?:\/[\w./-]*)?$/

/** The same, as a dynamic import's literal: in quotes, or in backticks with nothing put in. */
const SDK_LITERAL = /^(['"`])songstress(?:\/[\w./-]*)?\1$/

/** Whether an import's names are a value's: one at least, or none at all (`import 'songstress/client'`). */
const ofValues = (entries: readonly { isType: boolean }[]) => entries.length === 0 || entries.some((entry) => !entry.isType)

/** Whether a file's code imports or re-exports the SDK, statically or dynamically, as the bundler's own parser
 * reads it: an import of types only (which the bundle drops), a comment or a string is no import. */
function importsSdkIn(file: string, text: string): boolean {
  const { module } = parseSync(file, text)
  return (
    module.staticImports.some((each) => SDK.test(each.moduleRequest.value) && ofValues(each.entries)) ||
    module.staticExports.some((each) => each.entries.some((entry) => !entry.isType && SDK.test(entry.moduleRequest?.value ?? ''))) ||
    module.dynamicImports.some(({ moduleRequest }) => SDK_LITERAL.test(text.slice(moduleRequest.start, moduleRequest.end)))
  )
}

/** Whether the code under src/ imports the SDK: its tests too unless `tests` is false. */
export async function importsSdk(folder: string, tests = true): Promise<boolean> {
  for (const file of await sourcesOf(folder, tests)) if (importsSdkIn(file, await readFile(file, 'utf8'))) return true
  return false
}

/** The `name` of the package.json at `path`, when there is one. */
function packageName(path: string): string | undefined {
  try {
    return (JSON.parse(readFileSync(path, 'utf8')) as { name?: unknown }).name as string | undefined
  } catch {
    return undefined
  }
}

/** Whether Yarn's Plug'n'Play resolves `songstress` from the folder: only while the command runs under it
 * (`yarn songstress …`), as the bundler then resolves through it too. */
function resolvesThroughPnp(folder: string): boolean {
  if (!(process.versions as { pnp?: string }).pnp) return false
  try {
    createRequire(join(folder, 'package.json')).resolve('songstress/package.json')
    return true
  } catch {
    return false
  }
}

/** Whether `songstress` resolves from the folder as its bundler resolves it: a `node_modules/songstress` in the
 * folder or one above it (a workspace's), the SDK's own package around it (its examples import it by name), or
 * Yarn's Plug'n'Play while the command runs under it. The bundler reads no NODE_PATH, so neither does this. */
export function sdkResolves(folder: string): boolean {
  for (let dir = resolve(folder); ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'node_modules', 'songstress', 'package.json'))) return true
    if (packageName(join(dir, 'package.json')) === 'songstress') return true
    if (dirname(dir) === dir) return resolvesThroughPnp(folder)
  }
}

/** What to do when the SDK is not where the code needs it. */
export const notInstalled = (folder: string): string =>
  `songstress is not installed in ${folder}: run npm install there (pnpm install, yarn or bun install with yours), then try again. The extension's code imports it, and its build bundles it in.`

/** Refuses, saying what to run, when the code the build bundles imports the SDK (a test is none of it) and the SDK
 * is not installed where it is. */
export async function requireSdk(folder: string): Promise<void> {
  if ((await importsSdk(folder, false)) && !sdkResolves(folder)) throw new Error(notInstalled(folder))
}
