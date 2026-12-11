import type { MockHost } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clientHost } from './testing'
import { named, nodesOf, wordsOf } from './tree'
import { WORDS } from './words'

// Home on three stand-in lessons over two tracks (kit/fixture.tsx), before
// the first lesson, under way and finished; its search, its contents and
// starting again.

vi.mock('../lessons/index', async () => ({ LESSONS: (await import('./fixture')).FIXTURE }))
vi.mock('../lessons/course', async () => ({ COURSE: (await import('./fixture')).FIXTURE }))

let host: MockHost

async function home(options: Parameters<typeof clientHost>[0] = {}) {
  host = clientHost(options)
  vi.resetModules()
  await import('../client')
  const page = await host.mount('page', 'home')
  await vi.waitFor(() => expect(named(page.tree, 'hero')?.type).toBe('box'))
  return page
}

const FINISHED = { at: '2026-12-01T08:00:00.000Z', on: 'web' }
const kept = (done: Record<string, unknown>) => host.setStored('progress', { $version: 1, done, met: {} } as never)
const lesson = (id: string) => ({ type: 'navigate', to: { page: 'lesson', params: { lesson: id } } })

afterEach(() => host.remove())

describe('the hero', () => {
  it('before the first lesson: what Playground is, and the first lesson', async () => {
    const page = await home()
    expect(wordsOf(named(page.tree, 'hero'))).toEqual([
      'Learn to build Songstress extensions',
      '3 short lessons. Each explains one part, shows the code that runs it, and checks itself when you do it.',
      'Start the first lesson',
    ])
    expect(await page.press('Start the first lesson')).toEqual(lesson('welcome'))
    await page.unmount()
  })

  it('under way: how far, and the next lesson with its track', async () => {
    const page = await home()
    await kept({ welcome: FINISHED })
    expect(named(page.tree, 'progress')).toMatchObject({ type: 'progress', variant: 'ring', value: 1 / 3, label: '1 of 3' })
    expect(wordsOf(named(page.tree, 'hero'))).toEqual(['1 of 3', 'Next', 'A project', 'Start here', 'Continue'])
    expect(await page.press('Continue')).toEqual(lesson('create'))
    await page.unmount()
  })

  it('finished: the sprite waves once, then idles, and the command that starts your own', async () => {
    const page = await home()
    await kept({ welcome: FINISHED, create: FINISHED, jsx: FINISHED })
    const sprite = nodesOf(page.tree).find((node) => node.type === 'sprite')
    expect(sprite).toMatchObject({ source: { asset: 'assets/sprite.webp' }, row: 3, loop: false, then: { row: 0 } })
    expect(wordsOf(named(page.tree, 'hero'))).toContain('You finished Playground')
    expect(await page.press('Copy the command')).toEqual({ type: 'copy', text: 'npm create songstress-extension@latest' })
    expect(await page.press('Open the docs')).toEqual({ type: 'openUrl', url: 'https://songstress.app/docs/develop/playground' })
    await page.unmount()
  })
})

describe('the contents', () => {
  it('lists each track with its lessons, done counted, the next lesson’s track open', async () => {
    const page = await home()
    await kept({ welcome: FINISHED, create: FINISHED })
    const start = named(page.tree, 'track-start')
    const components = named(page.tree, 'track-components')
    expect(start).toMatchObject({ title: 'Start here', subtitle: '2 of 2 done', open: false, leading: { name: 'play' } })
    expect(components).toMatchObject({ title: 'Components', subtitle: '0 of 1 done', open: true })
    expect((start?.children as { title: string }[] | undefined)?.map((node) => node.title)).toEqual(['Extensions', 'A project'])
    expect(named(page.tree, 'welcome')?.leading).toMatchObject({ name: 'check', tone: 'success' })
    expect(named(page.tree, 'jsx')?.leading).toMatchObject({ name: 'check', tone: 'muted' })
    expect(await page.press('jsx')).toEqual(lesson('jsx'))
    await page.unmount()
  })
})

describe('finding a lesson', () => {
  it('asks in words that fit the app’s search field', () => {
    // The web app's field fits about 27 characters of its placeholder and cuts the rest, at 1440 wide too.
    expect(WORDS.findPlaceholder.length).toBeLessThanOrEqual(24)
  })

  it('finds lessons by title and by a name of what they teach, Done where done', async () => {
    const page = await home()
    await kept({ jsx: FINISHED })
    await page.change('Find a lesson', 'jsxs')
    expect(named(page.tree, 'contents')).toBeUndefined()
    expect(named(page.tree, 'found-jsx')).toMatchObject({ title: 'Components and JSX', subtitle: 'Components', trailing: { type: 'badge', text: 'Done' } })
    await page.change('Find a lesson', 'project')
    expect(named(page.tree, 'found-create')).toBeDefined()
    expect(await page.press('found-create')).toEqual(lesson('create'))
    await page.unmount()
  })

  it('says when no lesson covers it, and shows the contents again once cleared', async () => {
    const page = await home()
    await page.change('Find a lesson', 'nothing like it')
    expect(wordsOf(page.tree)).toContain('No lesson covers that yet')
    await page.change('Find a lesson', '')
    expect(named(page.tree, 'contents')).toBeDefined()
    await page.unmount()
  })
})

describe('the foot of Home', () => {
  it('starts again once the member says yes: progress and every lesson key go', async () => {
    const page = await home({ answers: { 'storage.keys': async (prefix: string) => (prefix === 'lesson/' ? ['lesson/welcome'] : []) } })
    await kept({ welcome: FINISHED })
    await page.press('Reset my progress')
    await vi.waitFor(() => expect(wordsOf(named(page.tree, 'hero'))).toContain('Learn to build Songstress extensions'))
    expect(host.calls.some((call) => call.member === 'storage.delete' && call.args[0] === 'lesson/welcome')).toBe(true)
    expect(await page.press('Playground in the docs')).toEqual({ type: 'openUrl', url: 'https://songstress.app/docs/develop/playground' })
    await page.unmount()
  })

  it("shows the admin's line for every member at the top, when there is one", async () => {
    const page = await home({ settings: { welcome: 'Lessons on Thursdays at the club' } })
    await vi.waitFor(() => expect(wordsOf(page.tree)[0]).toBe('Lessons on Thursdays at the club'))
    await page.unmount()
  })
})
