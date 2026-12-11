import { songstress } from 'songstress/server'
import type { MockHost, Mounted } from 'songstress/testing'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { GUIDES } from '../../lessons/guides'
import { COURSE, placeOf, search } from '../course'
import { guideContext, serverHost, STORE } from '../testing'
import { CODE_KEY, named, nodesOf, showsDone, wordsOf } from '../tree'
import { elsewhereWords, positionLine, WORDS } from '../words'

// The guide, drawn by the server where client code does not run. Every lesson
// is rendered in it, one test a lesson of the course's list (the generated
// src/lessons/course.ts, which test/manifest.test.ts holds to the lessons'
// folders), so a lesson added cannot be left out: its words, its code, Read
// more and the pager, and its live part in the guide or the callout that says
// where it runs. Then the guide's home, and its commands: each acts for the
// member who ran it alone, and picks only its own tables' entries.

const MEMBER = 'member'

/** A server's drawn page: drawn, with no function anywhere (the server's one pass refuses one). */
function drawn(page: Mounted) {
  expect(page.error).toBeUndefined()
  expect(page.tree).toMatchObject({ ok: true })
  expect(JSON.stringify(page.tree)).not.toContain('$handler')
  return page.tree
}

describe('every lesson in the guide', () => {
  let host: MockHost

  beforeAll(async () => {
    vi.resetModules()
    host = await serverHost()
  })
  afterAll(() => host.remove())

  it('runs live exactly the lessons whose runs.store says so', () => {
    expect(COURSE.filter((lesson) => lesson.runs.store).map((lesson) => lesson.id)).toEqual(Object.keys(GUIDES))
  })

  for (const lesson of COURSE) {
    it(`${lesson.id}: its words, its code, Read more, the pager, and its live part or where it runs`, async () => {
      const page = await host.mount('page', 'guide-lesson', guideContext(lesson.id))
      const tree = drawn(page)
      const words = wordsOf(tree)
      const { track, index, count } = placeOf(lesson)
      expect(words.slice(0, 2)).toEqual([positionLine(track.title, index, count), lesson.title])
      expect(words).toEqual(expect.arrayContaining([WORDS.tryIt, WORDS.doThis, WORDS.theCode, WORDS.readMore, ...lesson.do.map((row) => row.text)]))
      // Its code, every tab of it, behind "Show the code" (test/code.test.ts holds the text to the files).
      expect(named(named(tree, CODE_KEY), 'code-open')).toMatchObject({ type: 'collapsible', title: WORDS.showTheCode })
      expect(nodesOf(named(tree, CODE_KEY)).filter((node) => node.type === 'text' && node.style === 'code')).toHaveLength(lesson.code.length)
      lesson.docs.forEach((link, at) => expect(named(tree, `docs-${at + 1}`)).toMatchObject({ title: link.title }))
      expect(named(tree, 'next')?.title).toEqual(expect.any(String))
      // No Refresh: the app draws the page again once a command run from it ends.
      expect(named(tree, 'refresh')).toBeUndefined()
      const part = GUIDES[lesson.id]
      if (part) {
        expect(named(tree, 'elsewhere')).toBeUndefined()
        // A row the guide cannot meet says where it runs; one it can says nothing yet.
        const away = lesson.elsewhere ? undefined : elsewhereWords(lesson.runs).row
        lesson.do.forEach((_row, at) => expect(named(tree, `do-${at + 1}`)?.subtitle).toBe(part.rows.includes(at) ? undefined : away))
      } else {
        expect(named(tree, 'elsewhere')).toMatchObject({ type: 'banner', title: (lesson.elsewhere ?? elsewhereWords(lesson.runs)).title })
      }
      expect(showsDone(tree)).toBe(false)
      await page.unmount()
    })
  }
})

describe('the guide', () => {
  let host: MockHost

  async function start() {
    vi.resetModules()
    host = await serverHost()
  }
  afterEach(() => host?.remove())

  const kept = (userId: string, key: string) => songstress.storage.get(key, { userId })
  const FINISHED = { at: '2026-12-01T08:00:00.000Z', on: 'web' }

  it('is in the sidebar where client code does not run, and the app\'s pages where it does', () => {
    const sidebar = manifest.contributes.sidebar
    expect(sidebar.find((entry) => entry.id === 'guide')).toMatchObject({ page: 'guide', when: '!clientCode' })
    expect(sidebar.find((entry) => entry.id === 'playground')).toMatchObject({ page: 'home', when: 'clientCode' })
    expect(manifest.contributes.pages.filter((page) => page.id.startsWith('guide'))).toEqual([
      expect.objectContaining({ id: 'guide', render: 'server' }),
      expect.objectContaining({ id: 'guide-lesson', render: 'server' }),
    ])
  })

  it('opens home with the hero, the contents and the foot, every lesson opening in the guide', async () => {
    await start()
    const page = await host.mount('page', 'guide', { params: {}, client: STORE })
    const tree = drawn(page)
    expect(wordsOf(named(tree, 'hero'))).toEqual(['Learn to build Songstress extensions', WORDS.guideHeroText(COURSE.length), WORDS.startFirst])
    expect(await page.press(WORDS.startFirst)).toEqual({ type: 'navigate', to: { page: 'guide-lesson', params: { lesson: COURSE[0]?.id } } })
    const contents = nodesOf(named(tree, 'contents'))
    expect(COURSE.filter((lesson) => contents.some((node) => node.id === lesson.id))).toHaveLength(COURSE.length)
    expect(await page.press(COURSE[1]?.id ?? '')).toEqual({ type: 'navigate', to: { page: 'guide-lesson', params: { lesson: COURSE[1]?.id } } })
    await page.unmount()
  })

  it('finds by a name of what a lesson teaches, through guide-find', async () => {
    await start()
    const page = await host.mount('page', 'guide', { params: {}, client: STORE })
    // An app sends what the field holds as input.value. The mock keeps no text typed into a field of a server's
    // page that has no onChange (a mock gap, in the handoff), so the command is run with the text by hand.
    expect(await page.submit(WORDS.findLabel)).toMatchObject({ type: 'invoke', command: 'guide-find', input: { value: '' } })
    const outcome = await host.run('guide-find', { value: ' useStored ' }, { source: 'action' })
    expect(outcome).toEqual({ action: { type: 'navigate', to: { page: 'guide', params: { find: 'useStored' } } } })
    const found = await host.mount('page', 'guide', { params: { find: 'useStored' }, client: STORE })
    expect(named(found.tree, 'found')).toMatchObject({ type: 'list' })
    expect(wordsOf(named(found.tree, 'found'))).toEqual(expect.arrayContaining(search('useStored').map((lesson) => lesson.title)))
    expect(await host.run('guide-find', { value: '  ' }, { source: 'action' })).toEqual({ action: { type: 'navigate', to: { page: 'guide', params: {} } } })
    await page.unmount()
    await found.unmount()
  })

  it('shows the progress the app keeps, and starts again for the member alone once they said yes', async () => {
    await start()
    for (const userId of [MEMBER, 'ana']) {
      await songstress.storage.set('progress', { $version: 1, done: { [COURSE[0]?.id ?? '']: FINISHED }, met: {} }, { userId })
      await songstress.storage.set('lesson/forms', { values: {}, source: 'form' }, { userId })
      await songstress.storage.set('sandbox/notes', 'kept', { userId })
    }
    const page = await host.mount('page', 'guide', { params: {}, client: STORE })
    expect(named(page.tree, 'progress')).toMatchObject({ label: `1 of ${COURSE.length}` })
    const reset = await page.press(WORDS.reset)
    expect(reset).toMatchObject({ type: 'confirm', destructive: true, action: { type: 'invoke', command: 'guide-reset' } })
    // It answers nothing: the app draws the page again once it ends, with nothing done.
    expect(await host.run('guide-reset', undefined, { source: 'action' })).toBeUndefined()
    expect(page.renders).toBe(2)
    expect(named(page.tree, 'progress')).toBeUndefined()
    expect(named(page.tree, 'start')).toMatchObject({ title: WORDS.startFirst })
    expect(await kept(MEMBER, 'progress')).toEqual({ $version: 1, done: {}, met: {} })
    expect(await songstress.storage.keys('', { userId: MEMBER })).toEqual(['progress'])
    expect(await kept('ana', 'lesson/forms')).toEqual({ values: {}, source: 'form' })
    expect(await kept('ana', 'progress')).toMatchObject({ done: { [COURSE[0]?.id ?? '']: FINISHED } })
    await page.unmount()
  })

  it('says there is no such lesson for an id it does not know, nor one every object has', async () => {
    await start()
    for (const id of ['nowhere', 'constructor', '__proto__']) {
      const page = await host.mount('page', 'guide-lesson', guideContext(id))
      expect(wordsOf(drawn(page))).toContain(WORDS.noLesson)
      expect(await page.press(WORDS.openContents)).toEqual({ type: 'navigate', to: { page: 'guide' } })
      await page.unmount()
    }
  })

  it('does nothing for a press no live part has, or a name every object has', async () => {
    await start()
    const ids = [...Object.keys(GUIDES), 'welcome', 'nowhere', 'constructor', '__proto__']
    for (const lesson of ids) {
      for (const press of ['nowhere', 'constructor', '__proto__', 'toString']) {
        expect(await host.run('guide-do', { lesson, press }, { source: 'action' })).toBeUndefined()
      }
    }
    expect(await host.run('guide-do', undefined, { source: 'action' })).toBeUndefined()
    expect(await kept(MEMBER, 'progress')).toBeUndefined()
  })

  it('meets a press\'s row for the member who pressed alone, and answers what the press does', async () => {
    await start()
    const outcome = await host.run('guide-do', { lesson: 'server-once', press: 'open' }, { userId: 'ana', source: 'action', client: STORE })
    expect(outcome?.action).toEqual({ type: 'navigate', to: { page: 'server-once' }, present: 'sheet' })
    expect(await kept('ana', 'progress')).toMatchObject({ $version: 1, met: { 'server-once': [0] } })
    expect(await kept(MEMBER, 'progress')).toBeUndefined()
  })

  it('finishes a lesson whose rows are presses alone, with the copy each press answers', async () => {
    await start()
    const outcome = await host.run('guide-do', { lesson: 'test-server', press: 'job' }, { userId: 'ana', source: 'action', client: STORE })
    expect(outcome?.action).toMatchObject({ type: 'copy', text: expect.stringContaining('-t "runs the practice job') })
    expect(await kept('ana', 'progress')).toMatchObject({ met: { 'test-server': [0] } })
    await host.run('guide-do', { lesson: 'test-server', press: 'route' }, { userId: 'ana', source: 'action', client: STORE })
    expect(await kept('ana', 'progress')).toMatchObject({ met: { 'test-server': [0, 1] }, done: { 'test-server': { on: 'ios' } } })
  })

  /** Whether the lesson page shows the row at `at` met (its check in the success tone). */
  const shownMet = (page: Mounted, at: number) => (named(page.tree, `do-${at + 1}`)?.leading as { tone?: string } | undefined)?.tone === 'success'

  it('is drawn again once Do it again ends, with the rows forgotten', async () => {
    await start()
    await songstress.storage.set('progress', { $version: 1, done: {}, met: { forms: [0] } }, { userId: MEMBER })
    const page = await host.mount('page', 'guide-lesson', guideContext('forms'))
    expect(shownMet(page, 0)).toBe(true)
    const again = await page.press(WORDS.doItAgain)
    expect(again).toEqual({ type: 'invoke', command: 'guide-again', input: { lesson: 'forms' } })
    await host.run('guide-again', { lesson: 'forms' }, { source: 'action' })
    expect(page.renders).toBe(2)
    expect(shownMet(page, 0)).toBe(false)
    expect(named(page.tree, 'again')).toBeUndefined()
    await page.unmount()
  })

  it('is drawn again after a press that meets a row: by the app, or, when the press opens a sheet over it, by guide-do', async () => {
    await start()
    const page = await host.mount('page', 'guide-lesson', guideContext('server-once'))
    const press = await page.press('Open the server’s page')
    expect(press).toMatchObject({ type: 'invoke', command: 'guide-do' })
    const outcome = await host.run('guide-do', (press as { input: unknown }).input, { source: 'action', client: STORE })
    // The app leaves a page a sheet covers undrawn: guide-do told it first.
    expect(outcome).toEqual({ action: { type: 'navigate', to: { page: 'server-once' }, present: 'sheet' } })
    expect(host.calls.filter((call) => call.member === 'ui.refresh').map((call) => call.args)).toEqual([[{ page: 'guide-lesson' }, { userId: MEMBER }]])
    expect(page.renders).toBe(2)
    expect(shownMet(page, 0)).toBe(true)
    await page.unmount()
    const lifecycle = await host.mount('page', 'guide-lesson', guideContext('lifecycle'))
    const ask = await lifecycle.press('Ask the server what it was told')
    // Nothing more to do: guide-do answers nothing, and the app draws the page again.
    expect(await host.run('guide-do', (ask as { input: unknown }).input, { source: 'action', client: STORE })).toBeUndefined()
    expect(host.calls.filter((call) => call.member === 'ui.refresh')).toHaveLength(1)
    expect(lifecycle.renders).toBe(2)
    expect(named(lifecycle.tree, 'enabled')).toBeDefined()
    await lifecycle.unmount()
  })

  it('forgets a lesson for the member who asked alone, and nothing for an id no lesson has', async () => {
    await start()
    const [first, second] = COURSE
    const both = { [first?.id ?? '']: [0], [second?.id ?? '']: [0] }
    for (const userId of [MEMBER, 'ana']) {
      await songstress.storage.set('progress', { $version: 1, done: { [first?.id ?? '']: FINISHED }, met: both }, { userId })
      await songstress.storage.set(`lesson/${first?.id}`, { made: true }, { userId })
      await songstress.storage.set(`lesson/${first?.id}/note`, 'kept', { userId })
    }
    expect(await host.run('guide-again', { lesson: '__proto__' }, { source: 'action' })).toBeUndefined()
    expect(await host.run('guide-again', { lesson: first?.id }, { source: 'action' })).toBeUndefined()
    expect(await kept(MEMBER, 'progress')).toEqual({ $version: 1, done: {}, met: { [second?.id ?? '']: [0] } })
    expect(await songstress.storage.keys('lesson/', { userId: MEMBER })).toEqual([])
    expect(await kept('ana', 'progress')).toMatchObject({ done: { [first?.id ?? '']: FINISHED }, met: both })
    expect(await songstress.storage.keys('lesson/', { userId: 'ana' })).toHaveLength(2)
  })
})
