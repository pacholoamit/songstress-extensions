import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parse } from 'parse5'
import { parseSync } from 'rolldown/utils'
import { afterEach, describe, expect, it } from 'vitest'
import { AT_ELEMENT_CAP, BUILT_AT_ELEMENT_CAP, OVER_ELEMENT_CAP } from '../test/viewElements'
import { VIEW_CAPS, viewWeight } from '../ui/viewContract'
import { bundle, warned } from './build.ts'
import { buildViews as buildWith, viewsUnfit, viewsWhere } from './views.ts'

const buildViews = async (folder: string, manifest: object) => (await buildWith(folder, manifest, bundle)).map((view) => view.path)

// songstress build's in-app views, and what check warns of them.

const manifest = { contributes: { views: [{ id: 'scope', title: 'Scope <live>', path: 'dist/views/scope.html', inApp: true }, { id: 'wall', title: 'Wall', path: 'wall.html' }] } }

let folder = ''
afterEach(async () => {
  if (folder) await rm(folder, { recursive: true, force: true })
})

async function project(files: Record<string, string>): Promise<string> {
  folder = await mkdtemp(join(tmpdir(), 'songstress-views-'))
  for (const [path, text] of Object.entries(files)) {
    await mkdir(join(folder, path, '..'), { recursive: true })
    await writeFile(join(folder, path), text)
  }
  return folder
}

describe('an in-app view, built', () => {
  it('is one file: its markup, its style, its code for the worker and the browser’s runner', async () => {
    const at = await project({
      'src/views/scope.html': '<!doctype html><html><body><p id="count">0</p></body></html>',
      'src/views/scope.css': 'p { color: var(--songstress-text) }',
      'src/views/scope.ts': 'const words: string = "</script>"; console.log(words)',
    })
    expect(await buildViews(at, manifest)).toEqual(['dist/views/scope.html'])
    const built = await readFile(join(at, 'dist/views/scope.html'), 'utf8')
    expect(built).toContain('<title>Scope &lt;live></title>')
    expect(built).toContain('p { color: var(--songstress-text) }')
    expect(built).toContain('<p id="count">0</p>')
    expect(built).toMatch(/<script type="songstress\/view">[\s\S]*<\\\/script>[\s\S]*<\/script>/)
    expect(built).toContain('<script data-songstress-runner data-view="scope">')
    expect(await viewsUnfit(at, manifest)).toEqual([])
  })

  // A page written whole, as an editor makes one: the style in its head was lost without a word before API 0.1.18.
  it('keeps the style of its page’s head, first in its markup, and says what else of the page it leaves out', async () => {
    const at = await project({ 'src/views/scope.html': '<!doctype html><html><head><style>p { margin: 0 }</style></head><body><p id="count">0</p></body></html>' })
    const markup = async () => /<body>\n([\s\S]*?)\n<script/.exec(await readFile(join(at, 'dist/views/scope.html'), 'utf8'))?.[1]
    expect(warned(await buildWith(at, manifest, bundle))).toEqual([])
    expect(await markup()).toBe('<style>p { margin: 0 }</style>\n<p id="count">0</p>')
    expect(await viewsUnfit(at, manifest)).toEqual([])

    const head = '<meta charset="utf-8"><title>Mine</title><link rel="stylesheet" href="mine.css"><style media="screen">p > b { color: red }</style>'
    await writeFile(join(at, 'src/views/scope.html'), `<!doctype html><html lang="en"><head>${head}</head><body class="wide"><p><b>0</b></p><style>b { color: blue }</style></body></html>`)
    const told = 'The build leaves out of src/views/scope.html: <meta>, <title>, <link>, the attributes of <body>. A view keeps what is inside <body> and each <style> of the head; its title comes from songstress.json, and it loads nothing from an address.'
    expect(warned(await buildWith(at, manifest, bundle))).toEqual([`warns dist/views/scope.html: ${told}`])
    expect(await markup()).toBe('<style media="screen">p > b { color: red }</style>\n<p><b>0</b></p><style>b { color: blue }</style>')
    // Of the source, whether it was built or not.
    const found = [{ code: 'VIEW_LEFT_OUT', pointer: '/contributes/views/0', message: told }]
    expect(await viewsUnfit(at, manifest)).toEqual(found)
    await rm(join(at, 'dist'), { recursive: true })
    expect(await viewsUnfit(at, manifest)).toEqual(found)
  })

  it('keeps its code whole when it holds an HTML comment’s opening and a script tag (review M4)', async () => {
    const at = await project({ 'src/views/scope.html': '<p id="count">0</p>', 'src/views/scope.ts': 'const a = "<!--"; const b = /<script>/; console.log(a, b.test("<script>"))' })
    await buildViews(at, manifest)
    const built = await readFile(join(at, 'dist/views/scope.html'), 'utf8')
    const code = /<script type="songstress\/view">([\s\S]*?)<\/script>/.exec(built)?.[1] ?? ''
    expect(code).not.toMatch(/<!--|<script/i)
    expect(code).toContain('\\x3C!--')
    // What follows the code is still the runner, not swallowed by it.
    expect(built).toContain('<script data-songstress-runner data-view="scope">')
  })

  // The HTML parser ends the script at a "</script" anywhere in its text, and "<!--" or "<script" upsets where
  // it ends: none stands in the built file, and the code still runs as it was written, whether each was in a
  // string, a regular expression, a comment or the code itself.
  it('keeps no "</script", "<!--" or "<script" in its code, wherever the code had one, and the code reads the same', async () => {
    const code = 'globalThis.seen = [1</script/.test("x"), "</script>", /<script/.test("<script"), `<!--${1}`, x<!--y]; // </script'
    const at = await project({ 'src/views/scope.html': '<p id="count">0</p>', 'src/views/scope.ts': '' })
    await buildWith(at, manifest, async () => code)
    const built = await readFile(join(at, 'dist/views/scope.html'), 'utf8')
    const kept = /<script type="songstress\/view">\n([\s\S]*?)\n<\/script>/.exec(built)?.[1] ?? ''
    // In a literal or a comment, each stands escaped; in code, a space after its "<" (as a module reads it).
    expect(kept).toBe('globalThis.seen = [1< /script/.test("x"), "<\\/script>", /\\x3Cscript/.test("\\x3Cscript"), `\\x3C!--${1}`, x< !--y]; // <\\/script')
    expect(parseSync('view.js', kept, { sourceType: 'script' }).errors).toEqual([])
  })

  // Where each sequence stands is read from the code parsed: code that does not parse is never rewritten blind,
  // which could turn a sequence in the code itself into an escape that is no JavaScript.
  it('is refused when its code holds one of those sequences and does not parse, and nothing is written', async () => {
    const at = await project({ 'src/views/scope.html': '<p id="count">0</p>', 'src/views/scope.ts': '' })
    // `await` as a name: a classic script's, which a module cannot hold.
    const sloppy = 'var await = 1; globalThis.seen = [await, 1</script/.test("x"), "</script>"]'
    await expect(buildWith(at, manifest, async () => sloppy)).rejects.toThrow(/The view scope's code, bundled, does not parse/)
    await expect(readFile(join(at, 'dist/views/scope.html'), 'utf8')).rejects.toThrow()
  })

  // build reads a manifest check has not: what it cannot read of it, it says, and never as a TypeError.
  it('says what of the manifest it cannot read, and builds nothing', async () => {
    const at = await project({ 'src/views/scope.html': '<p id="count">0</p>' })
    await expect(buildViews(at, { contributes: { views: 'scope' } })).rejects.toThrow("songstress.json's contributes.views is no list")
    await expect(buildViews(at, { contributes: { views: [{ id: 'scope', path: 'dist/views/scope.html', inApp: true }] } })).rejects.toThrow("songstress.json's contributes.views[0]")
  })

  it('names the view to its runner in a quoted attribute, whatever its id', async () => {
    const at = await project({ 'src/views/x.html': '<p id="count">0</p>' })
    await buildViews(at, { contributes: { views: [{ id: 'a"b&c', title: 'X', path: 'dist/views/x.html', inApp: true }] } })
    expect(await readFile(join(at, 'dist/views/x.html'), 'utf8')).toContain('<script data-songstress-runner data-view="a&quot;b&amp;c">')
  })

  it('is built inside its folder alone, whatever its manifest says (review M11)', async () => {
    const at = await project({ 'src/views/scope.html': '<p id="count">0</p>' })
    const outside = { contributes: { views: [{ id: 'scope', title: 'Scope', path: 'dist/../../x.html', inApp: true }] } }
    await expect(buildViews(at, outside)).rejects.toThrow(/no plain path inside the package/)
  })

  it('is refused when it holds more than the app draws', async () => {
    const at = await project({ 'src/views/scope.html': '<i></i>'.repeat(VIEW_CAPS.elements + 1) })
    await expect(buildViews(at, manifest)).rejects.toThrow(/elements, and the app draws 4000 at most/)
  })

  it('weighs its file as parsed: its elements, its style, and a password’s dots', () => {
    const weigh = (file: string) => viewWeight(parse(file, { scriptingEnabled: false }))
    // A sheet of the head counts, its meta and title do not; the div, the p, the style in the body and the script do.
    const file = '<head><meta charset="utf-8"><title>x</title><style>b{}</style></head><div style="color: red"><p>x</p><style>a{}</style></div><script>1</script>'
    expect(weigh(file)).toEqual({ elements: 5, styleChars: 3 + 10 + 3, passwordStyle: false })
    expect(weigh('<input style=-webkit-text-security:disc>').passwordStyle).toBe(true)
  })
})

describe('songstress check, of in-app views', () => {
  it('warns of one with nothing to build it from (its source will do), and of markup the app takes out', async () => {
    let at = await project({})
    expect((await viewsUnfit(at, manifest)).map((found) => found.code)).toEqual(['VIEW_MISSING'])
    await rm(at, { recursive: true, force: true })
    at = await project({ 'src/views/scope.html': '<p id="count">0</p>' })
    expect(await viewsUnfit(at, manifest)).toEqual([])
    await rm(at, { recursive: true, force: true })
    at = await project({ 'dist/views/scope.html': '<a href="https://example.com" onclick="go()">x</a><script>alert(1)</script><input type="password" autofocus>' })
    const [found] = await viewsUnfit(at, manifest)
    expect(found?.code).toBe('VIEW_STRIPPED')
    expect(found?.pointer).toBe('/contributes/views/0')
    for (const what of ['a script', 'an on… attribute', 'an address', 'autofocus', 'a password']) expect(found?.message).toContain(what)
    // A file made with another tool has a head of its own: the app takes its style alone.
    await writeFile(join(at, 'dist/views/scope.html'), '<!doctype html><html><head><title>x</title><link rel="stylesheet" href="x.css"><style>p { margin: 0 }</style></head><body><p>0</p></body></html>')
    expect(await viewsUnfit(at, manifest)).toEqual([{ code: 'VIEW_STRIPPED', pointer: '/contributes/views/0', message: 'The app takes out of dist/views/scope.html: <link>, outside its markup.' }])
  })
})

describe('a view’s elements, as the app counts them (review M11)', () => {
  it('are warned of by check over the cap, and not at it: the same file the app takes and refuses', async () => {
    let at = await project({ 'dist/views/scope.html': AT_ELEMENT_CAP })
    expect(await viewsUnfit(at, manifest)).toEqual([])
    await rm(at, { recursive: true, force: true })
    at = await project({ 'dist/views/scope.html': OVER_ELEMENT_CAP })
    expect(await viewsUnfit(at, manifest)).toEqual([expect.objectContaining({ code: 'VIEW_TOO_HEAVY', message: expect.stringContaining(`${VIEW_CAPS.elements + 1} elements`) })])
  })

  it('are counted by build in the file it makes, its runner among them', async () => {
    let at = await project({ 'src/views/scope.html': BUILT_AT_ELEMENT_CAP })
    expect(await buildViews(at, manifest)).toEqual(['dist/views/scope.html'])
    expect(await viewsUnfit(at, manifest)).toEqual([])
    await rm(at, { recursive: true, force: true })
    at = await project({ 'src/views/scope.html': AT_ELEMENT_CAP })
    expect((await viewsUnfit(at, manifest)).map((found) => found.code)).toEqual(['VIEW_TOO_HEAVY'])
    await expect(buildViews(at, manifest)).rejects.toThrow(`${VIEW_CAPS.elements + 1} elements, and the app draws ${VIEW_CAPS.elements} at most`)
  })
})

describe('a view whose style dresses a field as a password box (review M3)', () => {
  it('is refused by build, and check warns of it built or not', async () => {
    let at = await project({ 'src/views/scope.html': '<input id="pin" type="text">', 'src/views/scope.css': '#pin { -webkit-text-\\73 ecurity: disc }' })
    expect((await viewsUnfit(at, manifest)).map((found) => found.code)).toEqual(['VIEW_TEXT_SECURITY'])
    await expect(buildViews(at, manifest)).rejects.toThrow(/text-security.*a password box/)
    await rm(at, { recursive: true, force: true })
    at = await project({ 'dist/views/scope.html': '<input id="pin" style="-webkit-text-security:disc">' })
    const [found] = await viewsUnfit(at, manifest)
    expect(found).toEqual({ code: 'VIEW_TEXT_SECURITY', pointer: '/contributes/views/0', message: expect.stringContaining('draws its typing as a password’s dots') })
    await rm(at, { recursive: true, force: true })
    at = await project({ 'src/views/scope.html': '<style>.text-security-off { color: red }</style><input id="pin">' })
    expect(await viewsUnfit(at, manifest)).toEqual([])
  })
})

describe('where an in-app view is drawn, as check says', () => {
  it('is said of each in-app view: Chromium browsers on a computer and the Windows desktop, and the browser elsewhere', () => {
    const manifest = { contributes: { views: [{ id: 'page', title: 'Page', path: 'dist/page.html' }, { id: 'scope', title: 'Scope', path: 'dist/scope.html', inApp: true }] } }
    expect(viewsWhere(manifest)).toEqual([
      expect.objectContaining({ code: 'VIEW_IN_APP_WHERE', pointer: '/contributes/views/1', message: expect.stringMatching(/Chromium browsers on a computer.*and in the Windows desktop app; in a phone's or a tablet's browser, Safari, Firefox, the macOS and Linux desktop apps and the phones' apps/) }),
    ])
  })
})
