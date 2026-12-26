// The code each lesson shows is its files' own text, held once. The server
// entry holds it (src/lessons/sources.ts, each file read with ?raw as it is
// built from); the command code-read answers it to the app's lesson page, one
// tab when the person opens it; and the client entry's bundle carries none of
// it.

import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { COURSE } from '../src/kit/course'
import { shownOf, tabId } from '../src/kit/region'
import { shownText } from '../src/kit/shownCode'
import { clientHost, guideContext, lessonContext, serverHost } from '../src/kit/testing'
import { CODE_KEY, named, nodesOf } from '../src/kit/tree'
import type { CodePart, LessonData } from '../src/kit/types'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** A lesson's file, as it is on disk. */
const fileOf = (lesson: LessonData, file: string) => readFileSync(join(ROOT, 'src/lessons', lesson.id, file), 'utf8')

/** What a tab must show: its file's text, as the lesson shows it (kit/region.ts). */
const expected = (lesson: LessonData, part: CodePart) => shownOf(part, fileOf(lesson, part.file))

/** The code a page shows: the texts of its code section. */
const codeOf = (tree: unknown) => nodesOf(named(tree, CODE_KEY)).filter((node) => node.type === 'text' && node.style === 'code').map((node) => node.text)

let host: MockHost | undefined

afterEach(() => host?.remove())

describe('code-read', () => {
  it('answers each tab of every lesson with its file’s own text, as the lesson shows it', async () => {
    vi.resetModules()
    host = await serverHost()
    for (const lesson of COURSE) {
      for (const part of lesson.code) {
        const answer = await host.run('code-read', { lesson: lesson.id, part: tabId(part) })
        expect(answer, `${lesson.id}: ${part.tab}`).toEqual({ value: expected(lesson, part) })
        expect(expected(lesson, part).trim(), `${lesson.id}: ${part.tab}`).not.toBe('')
      }
    }
  })

  it('answers nothing for a lesson, or a tab, there is not', async () => {
    vi.resetModules()
    host = await serverHost()
    const asks = [undefined, {}, { lesson: 'nowhere', part: 'example.tsx' }, { lesson: 'buttons', part: 'nothing.tsx' }, { lesson: '__proto__', part: 'example.tsx' }, { lesson: 'buttons', part: 'constructor' }, { lesson: 'constructor', part: 'toString' }]
    for (const input of asks) expect(await host.run('code-read', input), JSON.stringify(input)).toEqual({ value: undefined })
  })
})

describe('the guide', () => {
  it('draws each lesson’s code, every tab, from the same text', async () => {
    vi.resetModules()
    host = await serverHost()
    for (const lesson of COURSE) {
      const page = await host.mount('page', 'guide-lesson', guideContext(lesson.id))
      expect(codeOf(page.tree), lesson.id).toEqual(lesson.code.map((part) => expected(lesson, part)))
      await page.unmount()
    }
  })
})

describe('the app’s lesson page', () => {
  it('shows what code-read answers, the file’s own text, once the person opens it', async () => {
    host = clientHost()
    vi.resetModules()
    await import('../src/client')
    // The server's command, stood in for on the mock app by the same function.
    songstress.commands.register<{ lesson: string; part: string }>('code-read', (input) => ({ value: shownText(input.lesson, input.part) }))
    const lesson = COURSE.find((each) => each.id === 'stored') as LessonData
    const page = await host.mount('page', 'lesson', lessonContext(lesson.id))
    await page.change('Show the code', true)
    for (const part of lesson.code) {
      await page.press(part.tab)
      await vi.waitFor(() => expect(codeOf(page.tree)).toEqual([expected(lesson, part)]))
    }
    await page.unmount()
  })
})

describe('the package', () => {
  beforeAll(() => {
    const sdk = dirname(createRequire(import.meta.url).resolve('songstress/package.json'))
    execFileSync(process.execPath, [join(sdk, 'src/cli/main.ts'), 'build', ROOT], { stdio: 'pipe' })
  }, 120_000)

  it('holds its view as the lesson shows it, the style of the head first in the markup', () => {
    const views = COURSE.find((each) => each.id === 'views') as LessonData
    const page = fileOf(views, 'scope.html')
    const [style, main] = [/<style>[\s\S]*<\/style>/, /<main>[\s\S]*<\/main>/].map((part) => part.exec(page)?.[0])
    expect(readFileSync(join(ROOT, 'dist/lessons/views/scope.html'), 'utf8')).toContain(`<body>\n${style}\n\n${main}`)
  })

  it('holds each file’s text once, in the server entry, and none in the client entry', () => {
    const server = readFileSync(join(ROOT, 'dist/server.js'), 'utf8')
    const client = readFileSync(join(ROOT, 'dist/client.js'), 'utf8')
    // A comment the bundler leaves out of code: in a bundle only a file read as text holds it.
    const marker = '#region example'
    const count = (text: string) => text.split(marker).length - 1
    const files = COURSE.flatMap((lesson) => [...new Set(lesson.code.map((part) => part.file))].map((file) => fileOf(lesson, file)))
    expect(count(server)).toBe(files.reduce((sum, text) => sum + count(text), 0))
    expect(count(client)).toBe(0)
  })
})
