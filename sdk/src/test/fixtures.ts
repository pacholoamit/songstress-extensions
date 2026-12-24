// Files this package writes for the Go server's extension host
// (apps/pocketbase/internal/extensions) to read in place:
//
//   testdata/api-permissions.json        every member of the API with the
//                                        permission its call needs, for the
//                                        host's own table to agree with
//   testdata/tunelog.server.generated.js the example extension's server
//                                        entry, built as an author's build
//                                        would build it: one classic script,
//                                        the SDK inside it
//   testdata/tunelog.songstress          the example packed as `songstress
//                                        pack` packs it, for the server to
//                                        install from a file: its manifest
//                                        (the images left out, as the example
//                                        ships none) and that entry
//
// They are stale when the API or the example moves: then fixtures.test.ts
// fails, and "pnpm --dir packages/extensions fixtures:record" writes them
// again. Run the Go tests after: they must agree with both.
//
// Each is built from this package alone, wherever it sits: in Songstress's
// repository, vendored into another (the official extensions' `sdk/`) or
// installed from npm. A bundle names each file it holds in a comment, from
// where the build ran; one installed is named from its own `node_modules/`
// on (fromItsPackage), so the pnpm store's layout is in no fixture. The one
// fixture that needs Songstress's repository, the starter's view (the
// starter sits beside the SDK there), is built only where IN_SONGSTRESS.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from '../cli/build.ts'
import { buildViews } from '../cli/views.ts'
import { zipArchive } from '../cli/zip.ts'
import { API_PERMISSIONS, type Needs } from '../host'
import { API_VERSION } from '../version'

const inPackage = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url))

/** This package in Songstress's own repository, where the starter (create-songstress-extension) sits beside it and
 * the Go server reads the fixtures: false in a copy vendored elsewhere or installed from npm. */
export const IN_SONGSTRESS = existsSync(inPackage('../../apps/pocketbase/go.mod'))

/** A bundle as a fixture keeps it: each module comment that names an installed file names it from its own package's
 * `node_modules/` on (`// node_modules/preact/dist/preact.mjs`), never by the path to wherever the store sits. */
export const fromItsPackage = (code: string): string => code.replace(/^(\s*\/\/ )[^\n]*node_modules\//gm, '$1node_modules/')

export const PERMISSIONS_FILE = inPackage('testdata/api-permissions.json')
export const TUNELOG_FILE = inPackage('testdata/tunelog.server.generated.js')
export const TUNELOG_PACKAGE_FILE = inPackage('testdata/tunelog.songstress')
export const COMPONENTS_FILE = inPackage('testdata/components.server.generated.js')

export const ROWS_VIEW_FILE = inPackage('src/test/views/rows.built.html')
export const SIZE_VIEW_FILE = inPackage('src/test/views/size.built.html')
export const STARTER_VIEW_FILE = inPackage('src/test/views/starter.built.html')

/** The SDK's entries as an author's build resolves them, from this package's sources. */
export const SDK_ALIAS: Record<string, string> = {
  'songstress/ui/server/jsx-runtime': inPackage('src/ui/server/jsx-runtime.ts'),
  'songstress/ui/jsx-runtime': inPackage('src/ui/jsx-runtime.ts'),
  'songstress/ui': inPackage('src/ui.ts'),
  'songstress/server': inPackage('src/server.ts'),
  'songstress/client': inPackage('src/client.ts'),
}

const sorted = (table: Readonly<Record<string, Needs>>) =>
  Object.fromEntries(Object.entries(table).sort(([a], [b]) => (a < b ? -1 : 1)))

/** API_PERMISSIONS as JSON, each table's members in order. */
export function permissionsFixture(): string {
  const fixture = {
    note: 'Written by "pnpm --dir packages/extensions fixtures:record" from src/host.ts. Never edit it by hand.',
    apiVersion: API_VERSION,
    shared: sorted(API_PERMISSIONS.shared),
    server: sorted(API_PERMISSIONS.server),
    client: sorted(API_PERMISSIONS.client),
  }
  return `${JSON.stringify(fixture, null, 2)}\n`
}

const BUNDLE_HEADER =
  '// Written by "pnpm --dir packages/extensions fixtures:record" from examples/tunelog/src/server.ts\n' +
  '// and the SDK it imports. Never edit it by hand.\n'

/** The example's server entry as one classic script, built as `songstress build` builds one. */
export async function tunelogBundle(): Promise<string> {
  const code = await bundle(inPackage('examples/tunelog/src/server.ts'), {
    alias: { 'songstress/server': inPackage('src/server.ts') },
  })
  return BUNDLE_HEADER + fromItsPackage(code)
}

/** The conformance page of the component runtime (src/test/components.server.tsx), built as a server entry. */
export async function componentsBundle(): Promise<string> {
  const header =
    '// Written by "pnpm --dir packages/extensions fixtures:record" from src/test/components.server.tsx\n' +
    '// and the SDK it imports. Never edit it by hand.\n'
  return header + fromItsPackage(await bundle(inPackage('src/test/components.server.tsx'), { alias: SDK_ALIAS }))
}

/** The example as its archive: its manifest without the images it does not ship, and its built entry. */
export async function tunelogPackage(): Promise<Uint8Array> {
  const manifest = JSON.parse(readFileSync(inPackage('examples/tunelog/songstress.json'), 'utf8'))
  delete manifest.icon
  delete manifest.banner
  delete manifest.screenshots
  const encode = (text: string) => new TextEncoder().encode(text)
  return zipArchive([
    { path: 'songstress.json', data: encode(`${JSON.stringify(manifest, null, 2)}\n`) },
    { path: manifest.entry.server, data: encode(await tunelogBundle()) },
  ])
}

export function readFixture(file: string): Buffer | null {
  return existsSync(file) ? readFileSync(file) : null
}

export function writeFixture(file: string, data: string | Uint8Array): void {
  writeFileSync(file, data)
}

/** One in-app view built as `songstress build` builds it, from its markup, its style and its code. */
async function builtView(id: string, files: { html: string; css: string; code: string }): Promise<string> {
  // A folder of the package's own (its build output, never kept): the bundle names its files from there.
  const folder = inPackage(`dist/view-fixtures/${id}`)
  await rm(folder, { recursive: true, force: true })
  try {
    await mkdir(join(folder, 'src/views'), { recursive: true })
    await writeFile(join(folder, `src/views/${id}.html`), files.html)
    await writeFile(join(folder, `src/views/${id}.css`), files.css)
    await writeFile(join(folder, `src/views/${id}.ts`), files.code)
    const manifest = { contributes: { views: [{ id, title: id, path: `dist/views/${id}.html`, inApp: true }] } }
    await buildViews(folder, manifest, (input, options) => bundle(input, { ...options, alias: { 'songstress/view': inPackage('src/view.ts') } }))
    return fromItsPackage(await readFile(join(folder, `dist/views/${id}.html`), 'utf8'))
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

/** The SDK's own view of many rows (src/test/views/rows.ts), built: the stub runs it through the app's frame. */
export async function rowsView(): Promise<string> {
  const titles = Array.from({ length: 100 }, (_, n) => `<p id="row-${String(n).padStart(3, '0')}-title"></p>`).join('')
  const rows = Array.from({ length: 1000 }, (_, n) => `<i id="r${n}"></i>`).join('')
  const html = `<main><p id="out">Starting</p><section>${titles}</section><section>${rows}</section></main>\n`
  return builtView('rows', { html, css: 'p,i{display:block;overflow:hidden;height:4px}\n', code: readFileSync(inPackage('src/test/views/rows.ts'), 'utf8') })
}

/** The SDK's own view that says its size (src/test/views/size.ts), built: the stub opens it on a page and in an overlay. */
export async function sizeView(): Promise<string> {
  const html = '<main><p id="opened">Not told</p><p id="now">No change</p></main>\n'
  return builtView('size', { html, css: 'p{margin:0}\n', code: readFileSync(inPackage('src/test/views/size.ts'), 'utf8') })
}

/** The starter's view template (create-songstress-extension's template/code/src/views/scope), built: only in
 * Songstress's repository (IN_SONGSTRESS), where the starter sits beside this package. */
export async function starterView(): Promise<string> {
  const at = (ending: string) => readFileSync(inPackage(`../create-songstress-extension/template/code/src/views/scope.${ending}`), 'utf8')
  return builtView('scope', { html: at('html'), css: at('css'), code: at('ts') })
}
