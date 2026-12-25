// `songstress build`'s in-app views, and what `songstress check` warns of
// them (SPEC.md section 10, "Views"). Each view the manifest marks `inApp`,
// whose path is dist/<name>.html, is built from src/<name>.html (its markup),
// src/<name>.css (its style, when there is one) and src/<name>.ts (its code,
// when there is one: .tsx, .mts, .js and the rest, bundled as an entry is)
// into ONE file: the markup and the style as they are, the code in a
// `<script type="songstress/view">` the app runs in a worker, and a small
// runner of this package's so the same file works opened in a browser, where
// its calls answer not-available. The app keeps of the markup only what
// VIEW_MARKUP allows and draws no script of the file's; what it would take
// out, check names first.

import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { type DefaultTreeAdapterMap, parse, serializeOuter } from 'parse5'
import { isPlainPath } from '../paths.ts'
import { VIEW_CAPS, type ViewWeight, viewWeight } from '../ui/viewContract.ts'
import type { Finding } from './check.ts'
import { broughtIn, type Built, type RawImport } from './raw.ts'
import { insideLiteral } from './source.ts'
import { VIEW_RUNNER } from './viewRunner.ts'

const CODE = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs']

/** An in-app view as the manifest declares it: validated before this reads it. */
interface InApp {
  readonly id: string
  readonly title: string
  readonly path: string
}

/** What build tells of a manifest it cannot read: check, which reads it first, says what to write. */
const unread = (what: string) => new Error(`songstress.json's ${what}: run songstress check, which says what to write.`)

/** The one view of the manifest's list at `at`, when it is in-app: build reads a manifest check has not read, so
 * one it cannot read is said, never a TypeError. */
function inAppView(view: unknown, at: number): InApp[] {
  const raw = (typeof view === 'object' && view !== null ? view : {}) as Partial<Record<keyof InApp | 'inApp', unknown>>
  if (raw.inApp !== true) return []
  if (typeof raw.id === 'string' && typeof raw.title === 'string' && typeof raw.path === 'string') return [view as InApp]
  throw unread(`contributes.views[${at}] is an in-app view without a text id, title and path`)
}

function inAppViews(manifest: object): InApp[] {
  const views: unknown = (manifest as { contributes?: { views?: unknown } }).contributes?.views ?? []
  if (!Array.isArray(views)) throw unread('contributes.views is no list')
  return views.flatMap(inAppView)
}

/** A text as an attribute's value in double quotes. */
const attribute = (text: string) => text.replace(/[&"]/g, (c) => (c === '&' ? '&amp;' : '&quot;'))

const exists = (path: string) => access(path).then(() => true, () => false)

const BODY = /<body([^>]*)>([\s\S]*)<\/body>/i

/** The elements directly inside a document's `<head>` and `<body>`, as the parser puts them there. */
function elementsOf(html: string): DefaultTreeAdapterMap['element'][] {
  const page = parse(html, { scriptingEnabled: false }).childNodes.find((node) => node.nodeName === 'html')
  const parts = page && 'childNodes' in page ? page.childNodes : []
  return parts.flatMap((part) => ('childNodes' in part ? part.childNodes : [])).filter((node) => 'tagName' in node)
}

/** A page as a view takes it: its markup is what is inside `<body>`, each `<style>` that stands outside it (in the
 * `<head>`) first; or the whole text, when there is no `<body>`. What else stands outside, no view has: `left`. */
function pageOf(html: string): { markup: string; left: string[] } {
  const body = BODY.exec(html)
  if (!body) return { markup: html, left: [] }
  const [whole, attributes = '', inside = ''] = body
  const outside = elementsOf(html.slice(0, body.index) + html.slice(body.index + whole.length))
  const styles = outside.filter((one) => one.tagName === 'style').map((one) => serializeOuter(one))
  const left = outside.filter((one) => one.tagName !== 'style').map((one) => `<${one.tagName}>`)
  if (attributes.trim() !== '') left.push('the attributes of <body>')
  return { markup: [...styles, inside].join('\n'), left: [...new Set(left)] }
}

/** What the app holds a view's file to, the file parsed as the app's own parser parses it (scripting off): the
 * SDK's one count, so a file check and build take the app takes. */
const weightOf = (file: string): ViewWeight => viewWeight(parse(file, { scriptingEnabled: false }))

/** Why a view is heavier than the app draws; null when it is not. */
function overWeight(weight: ViewWeight): string | null {
  if (weight.elements > VIEW_CAPS.elements) return `${weight.elements} elements, and the app draws ${VIEW_CAPS.elements} at most`
  if (weight.styleChars > VIEW_CAPS.styleChars) return `${weight.styleChars} characters of style, and the app takes ${VIEW_CAPS.styleChars} at most`
  return null
}

/** What a view is told when its style dresses a field as a password box (VIEW_STYLE): the app does not draw it. */
const DRESSED = 'styles a field with text-security, which draws its typing as a password’s dots: the app draws no view that dresses a field as a password box'

/** What the HTML parser reads inside `<script>` as more than text: `</script` ends it, and after `<!--`, a
 * `<script` puts the parser where `</script>` no longer ends it. */
const UNSAFE = /<(\/script|!--|script)/gi

/** A script's text as it may stand inside `<script>`, with none of UNSAFE and the same code: in a string, a
 * template, a regular expression or a comment, `<\/` for `</` and `\x3C` for `<` (each is the same to JavaScript
 * there); in the code itself, a space after its `<` (`a</b/` is `a < /b/`), as nothing else is the same there.
 * Code that holds one and does not parse stops the build: which of the two it needs cannot be known. */
function scriptText(view: string, code: string): string {
  if (code.search(UNSAFE) < 0) return code
  const literal = insideLiteral(code)
  if ('fault' in literal) {
    const held = 'it holds "</script", "<!--" or "<script", which the build makes safe only in code it can read'
    throw new Error(`The view ${view}'s code, bundled, does not parse (${literal.fault}), and ${held}: write it, and what it imports, as modules.`)
  }
  return code.replace(UNSAFE, (_whole: string, rest: string, at: number) => {
    if (!literal.inside(at)) return `< ${rest}`
    return rest.startsWith('/') ? `<\\${rest}` : `\\x3C${rest}`
  })
}

/** The one file of a view: its markup, its style, its code and the runner. */
function viewDocument(view: { id: string; title: string }, markup: string, css: string | undefined, code: string | undefined): string {
  const style = css ? `<style>\n${css}\n</style>\n` : ''
  const script = code ? `<script type="songstress/view">\n${scriptText(view.id, code)}\n</script>\n` : ''
  const runner = `<script data-songstress-runner data-view="${attribute(view.id)}">\n${VIEW_RUNNER}\n</script>\n`
  const title = view.title.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${title}</title>\n${style}</head>\n<body>\n${markup.trim()}\n${script}${runner}</body>\n</html>\n`
}

async function codeOf(stem: string): Promise<string | undefined> {
  for (const extension of CODE) if (await exists(stem + extension)) return stem + extension
  return undefined
}

/** Bundles one file of code, as an entry is bundled (build.ts hands its own bundler), adding each file it takes as
 * text to `raw`. */
type Bundler = (input: string, options: { cwd: string; raw: RawImport[] }) => Promise<string>

/** What `songstress build` makes a view of, from src/: its markup, its sheet and its code's file, and what the build
 * tells of the markup's page (told). */
interface Sources {
  readonly markup: string
  readonly css?: string
  readonly code?: string
  readonly told?: string
}

async function sourcesOf(folder: string, path: string): Promise<Sources | undefined> {
  if (!path.startsWith('dist/') || !path.endsWith('.html')) return undefined
  const stem = join(folder, 'src', path.slice('dist/'.length, -'.html'.length))
  const html = await readFile(`${stem}.html`, 'utf8').catch(() => undefined)
  if (html === undefined) return undefined
  const { markup, left } = pageOf(html)
  const told = left.length > 0 ? leftOut(`src/${path.slice('dist/'.length)}`, left) : undefined
  return { markup, told, css: await readFile(`${stem}.css`, 'utf8').catch(() => undefined), code: await codeOf(stem) }
}

/** What the author of a page is told of the parts of it the build leaves out. */
const leftOut = (path: string, left: readonly string[]) =>
  `The build leaves out of ${path}: ${left.join(', ')}. A view keeps what is inside <body> and each <style> of the head; its title comes from songstress.json, and it loads nothing from an address.`

/** One view's file, built from src/ and weighed as the app will weigh it; undefined when there is no markup. Each
 * file its code takes as text is added to `raw`. */
async function builtView(folder: string, view: InApp, bundle: Bundler, raw: RawImport[]): Promise<{ text: string; told?: string } | undefined> {
  const sources = await sourcesOf(folder, view.path)
  if (!sources) return undefined
  const document = viewDocument(view, sources.markup, sources.css, sources.code ? await bundle(sources.code, { cwd: folder, raw }) : undefined)
  const weight = weightOf(document)
  const heavy = overWeight(weight)
  if (heavy) throw new Error(`The view ${view.id} holds ${heavy}: make it lighter.`)
  if (weight.passwordStyle) throw new Error(`The view ${view.id} ${DRESSED}.`)
  const bytes = Buffer.byteLength(document)
  if (bytes > VIEW_CAPS.fileBytes) {
    throw new Error(`The view ${view.id} is ${bytes} bytes built, and an in-app view is ${VIEW_CAPS.fileBytes >> 20} MiB at most: a server refuses it (view-too-large).${broughtIn([{ path: view.path, raw }])}`)
  }
  return { text: document, told: sources.told }
}

/** A file the build made, and its text, before it is written. */
export interface Made extends Built {
  readonly text: string
}

/** Writes what a build made, each file at its path in the folder; what was built, without the text. */
export async function written(folder: string, made: readonly Made[]): Promise<Built[]> {
  for (const { path, text } of made) {
    await mkdir(dirname(join(folder, path)), { recursive: true })
    await writeFile(join(folder, path), text)
  }
  return made.map(({ path, raw, told }) => ({ path, raw, told }))
}

/** The in-app views built, each by its path in the package with the files its code took as text, none written. */
export async function madeViews(folder: string, manifest: object, bundle: Bundler): Promise<Made[]> {
  const made: Made[] = []
  for (const view of inAppViews(manifest)) {
    // Read and written inside the folder alone: check reads the manifest, build does not.
    if (!isPlainPath(view.path)) throw new Error(`The view ${view.id} is at ${view.path}, which is no plain path inside the package.`)
    const raw: RawImport[] = []
    const built = await builtView(folder, view, bundle, raw)
    if (built !== undefined) made.push({ path: view.path, raw, ...built })
  }
  return made
}

/** The in-app views built and written. */
export const buildViews = async (folder: string, manifest: object, bundle: Bundler): Promise<Built[]> => written(folder, await madeViews(folder, manifest, bundle))

/** What the app takes out of a view's markup, as check names it: the first of each kind. */
const STRIPPED: readonly (readonly [RegExp, string])[] = [
  [/<script(?![^>]*(type\s*=\s*["']songstress\/view["']|data-songstress-runner))/i, 'a script (the app runs none of the file’s: the code goes in the view’s worker)'],
  [/\son[a-z]+\s*=/i, 'an on… attribute'],
  [/\s(href|xlink:href|ping|action|formaction|srcset|srcdoc|poster)\s*=/i, 'an address (href, action, srcset and the rest)'],
  [/<(link|meta|base|iframe|frame|object|embed|portal|svg|math|a|audio|video)[\s>/]/i, 'a link, a frame, an embed, an SVG, a link to follow or media'],
  [/\sautofocus\b/i, 'autofocus'],
  [/<input[^>]*type\s*=\s*["']?(password|file|image|hidden)/i, 'a password, file, image or hidden field'],
  [/<img[^>]*\ssrc\s*=\s*["'](?!data:image\/(png|jpeg|webp))/i, 'a picture that is no data: address of a PNG, JPEG or WebP (show the package’s own with update(id, { image }))'],
]

/** A view's file as check reads it: the built one, else the one `songstress build` would make of its sources (with no
 * code in its script: its elements and its style are the same without it). */
async function documentOf(folder: string, view: InApp, sources: Sources | undefined): Promise<string | undefined> {
  const built = await readFile(join(folder, view.path), 'utf8').catch(() => undefined)
  if (built !== undefined) return built
  return sources && viewDocument(view, sources.markup, sources.css, sources.code === undefined ? undefined : '')
}

/** What check warns of one view's file: too large, too heavy, style that dresses a field as a password box, or
 * markup the app takes out. */
function fileFindings(path: string, pointer: string, file: string): Finding[] {
  const found: Finding[] = []
  if (Buffer.byteLength(file) > VIEW_CAPS.fileBytes) found.push({ code: 'VIEW_TOO_LARGE', pointer, message: `${path} is over ${VIEW_CAPS.fileBytes >> 20} MiB: a server refuses the package (view-too-large).` })
  const weight = weightOf(file)
  const heavy = overWeight(weight)
  if (heavy) found.push({ code: 'VIEW_TOO_HEAVY', pointer, message: `${path} holds ${heavy}: the app does not draw it.` })
  if (weight.passwordStyle) found.push({ code: 'VIEW_TEXT_SECURITY', pointer, message: `${path} ${DRESSED}.` })
  const markup = (BODY.exec(file)?.[2] ?? file).replace(/<script[^>]*>[\s\S]*?<\/script>/gi, (tag) => tag.slice(0, tag.indexOf('>') + 1))
  const stripped = STRIPPED.filter(([pattern]) => pattern.test(markup)).map(([, what]) => what)
  // A page's own words of itself, which each built file has, are no loss.
  stripped.push(...pageOf(file).left.filter((one) => one !== '<meta>' && one !== '<title>').map((one) => `${one}, outside its markup`))
  if (stripped.length > 0) found.push({ code: 'VIEW_STRIPPED', pointer, message: `The app takes out of ${path}: ${stripped.join('; ')}.` })
  return found
}

/** What check warns of an in-app view: one with nothing to build it from, what the build leaves out of its page, and
 * what fileFindings finds of the file there is. It reads the built file when there is one, else the markup `songstress build` would build it from
 * (check runs before a build, as `pack` builds). */
export async function viewsUnfit(folder: string, manifest: object): Promise<Finding[]> {
  const found: Finding[] = []
  const views = (manifest as { contributes?: { views?: { inApp?: boolean }[] } }).contributes?.views ?? []
  for (const view of inAppViews(manifest)) {
    const pointer = `/contributes/views/${views.indexOf(view as never)}`
    const sources = await sourcesOf(folder, view.path)
    if (sources?.told) found.push({ code: 'VIEW_LEFT_OUT', pointer, message: sources.told })
    const file = await documentOf(folder, view, sources)
    if (file !== undefined) found.push(...fileFindings(view.path, pointer, file))
    else found.push({ code: 'VIEW_MISSING', pointer, message: `${view.path} is not in the folder, and there is no src/ markup to build it from.` })
  }
  return found
}
/** Where each in-app view is drawn, as check tells its author: inside the app in Chromium browsers on a computer
 * and in the Windows desktop alone, whose frames have a process of their own; in the browser everywhere else. */
export function viewsWhere(manifest: object): Finding[] {
  const views = (manifest as { contributes?: { views?: { inApp?: boolean }[] } }).contributes?.views ?? []
  return inAppViews(manifest).map((view) => ({
    code: 'VIEW_IN_APP_WHERE',
    pointer: `/contributes/views/${views.indexOf(view as never)}`,
    message: `${view.id} is drawn inside the app in Chromium browsers on a computer (Chrome, Edge and the others built on Chromium) and in the Windows desktop app; in a phone's or a tablet's browser, Safari, Firefox, the macOS and Linux desktop apps and the phones' apps it opens in the browser.`,
  }))
}
