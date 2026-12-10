import { songstress } from 'songstress/client'
import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lessonContext, MAC, PHONE, clientHost } from './testing'
import { named, nodesOf, showsDone, wordsOf } from './tree'

// The lesson page in each of its states, on three stand-in lessons over two
// tracks (kit/fixture.tsx), mounted as an app mounts it.

vi.mock('../lessons/index', async () => ({ LESSONS: (await import('./fixture')).FIXTURE }))
vi.mock('../lessons/course', async () => ({ COURSE: (await import('./fixture')).FIXTURE }))

let host: MockHost

async function start(options: Parameters<typeof clientHost>[0] = {}) {
  host = clientHost(options)
  vi.resetModules()
  await import('../client')
}

const open = (id: string, client = lessonContext(id).client) => host.mount('page', 'lesson', lessonContext(id, client))
const kept = (done: Record<string, unknown>, met: Record<string, number[]> = {}) => host.setStored('progress', { $version: 1, done, met } as never)
const FINISHED = { at: '2026-12-01T08:00:00.000Z', on: 'web' }

beforeEach(() => start())
afterEach(() => host.remove())

describe('a lesson not started', () => {
  it('says where it stands, explains, and checks nothing yet', async () => {
    const page = await open('create')
    const words = wordsOf(page.tree)
    expect(words.slice(0, 2)).toEqual(['Start here · 2 of 8', 'A project'])
    expect(words).toContain('Try it')
    expect(showsDone(page.tree)).toBe(false)
    expect(named(page.tree, 'do-1')?.leading).toMatchObject({ type: 'icon', name: 'check', tone: 'muted' })
    expect(named(page.tree, 'next')).toMatchObject({ title: 'Next track: Components', emphasis: 'secondary' })
    await page.unmount()
  })

  it('says there is no such lesson for an id it does not know, and opens the contents', async () => {
    const page = await open('nowhere')
    expect(wordsOf(page.tree)).toContain('There is no lesson by that name')
    expect(await page.press('Open the contents')).toEqual({ type: 'navigate', to: { page: 'home' } })
    await page.unmount()
  })
})

describe('doing a lesson', () => {
  it('checks the row, shows Done, toasts once, and turns Next primary', async () => {
    const page = await open('welcome')
    expect(await page.press('Do the first row')).toEqual({ type: 'toast', message: 'Lesson done', tone: 'success' })
    expect(showsDone(page.tree)).toBe(true)
    expect(named(page.tree, 'do-1')?.leading).toMatchObject({ tone: 'success' })
    expect(named(page.tree, 'do-2')?.leading).toMatchObject({ tone: 'muted' })
    expect(named(page.tree, 'next')).toMatchObject({ title: 'Next: A project', emphasis: 'primary' })
    expect(await page.press('Do the first row')).toBeUndefined()
    await page.unmount()
  })

  it('keeps progress in the stored store, versioned, and reads it back on the next open', async () => {
    const first = await open('welcome')
    await first.press('Do the first row')
    await first.unmount()
    // Sent as the difference to what was kept (a merge patch), and kept whole.
    const write = host.calls.filter((call) => call.member === 'storage.patch').at(-1)
    expect(write?.args[0]).toBe('progress')
    expect(await songstress.storage.get('progress')).toMatchObject({ $version: 1, done: { welcome: { on: 'web' } }, met: { welcome: [0] } })
    const again = await open('welcome')
    await vi.waitFor(() => expect(showsDone(again.tree)).toBe(true))
    await again.unmount()
  })

  it('shows Done the moment another device finishes it', async () => {
    const page = await open('welcome')
    await kept({ welcome: FINISHED }, { welcome: [0] })
    expect(showsDone(page.tree)).toBe(true)
    await page.unmount()
  })

  it('forgets the lesson with Do it again, its own keys too', async () => {
    const page = await open('welcome')
    await page.press('Do the first row')
    await page.press('Do it again')
    await vi.waitFor(() => expect(showsDone(page.tree)).toBe(false))
    expect(named(page.tree, 'do-1')?.leading).toMatchObject({ tone: 'muted' })
    expect(named(page.tree, 'again')).toBeUndefined()
    expect(host.calls.some((call) => call.member === 'storage.delete' && call.args[0] === 'lesson/welcome')).toBe(true)
    await page.unmount()
  })
})

describe('the pager', () => {
  it('goes back, on within a track, on to the next track, and finishes after the last', async () => {
    const first = await open('welcome')
    expect(named(first.tree, 'previous')).toBeUndefined()
    expect(await first.press('next')).toEqual({ type: 'navigate', to: { page: 'lesson', params: { lesson: 'create' } } })
    await first.unmount()
    const middle = await open('create')
    expect(await middle.press('previous')).toEqual({ type: 'navigate', to: { page: 'lesson', params: { lesson: 'welcome' } } })
    expect(await middle.press('next')).toEqual({ type: 'navigate', to: { page: 'lesson', params: { lesson: 'jsx' } } })
    await middle.unmount()
    const last = await open('jsx')
    expect(named(last.tree, 'next')).toMatchObject({ title: 'Finish' })
    expect(await last.press('next')).toEqual({ type: 'navigate', to: { page: 'home' } })
    await last.unmount()
  })
})

describe('a lesson that cannot run here', () => {
  it('says where it runs in place of its live part, and keeps its words, rows and code', async () => {
    const page = await open('jsx', PHONE)
    const words = wordsOf(page.tree)
    expect(words).toContain('Runs on the web and Mac apps')
    expect(named(page.tree, 'Do the first row')).toBeUndefined()
    expect(named(page.tree, 'do-1')).toMatchObject({ subtitle: 'In the web or Mac app' })
    expect(words).toContain('The code')
    await page.unmount()
  })

  it('runs on the Mac app as on the web', async () => {
    const page = await open('jsx', MAC)
    expect(named(page.tree, 'Do the first row')).toBeDefined()
    await page.unmount()
  })
})

describe('the code', () => {
  it('shows the region of the file, where it is, and copies it', async () => {
    const page = await open('welcome')
    const text = '  const greeting = <Text>Hello</Text>'.trim()
    expect(nodesOf(page.tree).some((node) => node.type === 'text' && node.style === 'code' && node.text === text)).toBe(true)
    expect(wordsOf(page.tree)).toContain('extensions/playground/src/lessons/welcome/example.tsx')
    expect(await page.press('copy-example.tsx')).toEqual({ type: 'copy', text })
    await page.unmount()
  })

  it('puts two files in tabs, and offers Copy once a file has its text', async () => {
    const page = await open('create')
    const tabs = nodesOf(page.tree).find((node) => node.type === 'tabs')
    expect((tabs?.tabs as { title: string }[] | undefined)?.map((tab) => tab.title)).toEqual(['Component', 'songstress.json'])
    expect(named(page.tree, 'copy-example.tsx')).toBeUndefined()
    expect(await page.press('copy-piece.json')).toEqual({ type: 'copy', text: '{\n  "contributes": {}\n}' })
    await page.unmount()
  })
})

describe('the settings it reads', () => {
  it('says the first paragraph only when the member asked for less', async () => {
    host.remove()
    await start({ settings: { explain: 'short' } })
    const page = await open('welcome')
    const prose = nodesOf(page.tree).find((node) => node.type === 'prose')
    await vi.waitFor(() => expect(nodesOf(page.tree).find((node) => node.type === 'prose')?.blocks).toEqual(['The first paragraph.']))
    expect(prose).toBeDefined()
    await page.unmount()
  })
})
