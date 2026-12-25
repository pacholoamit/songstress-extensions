import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, serverHost, standIn } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The command runs on the server: it
// is run on a mock server first, and in the app a stand-in answers what it
// answered, its keeping reaching the page as a write of server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** The two runs the walk makes: from code, then by the button's action. */
const RUNS = [
  { input: { a: 5, b: 4 }, context: { source: 'code' as const } },
  { input: { a: 5, b: 4 }, context: { source: 'action' as const } },
]

it('answers the value and the toast, and keeps how each run was made', async () => {
  vi.resetModules()
  const [code, press] = await onServer('commands-add', 'lesson/commands', RUNS)
  const toast = { type: 'toast', message: '5 + 4 = 9' }
  expect(code).toEqual({ outcome: { value: 9, action: toast }, kept: { sum: 9, source: 'code' } })
  expect(press).toEqual({ outcome: { value: 9, action: toast }, kept: { sum: 9, source: 'action' } })
})

it('answers with the newer handler once its id is registered again, and says so once', async () => {
  vi.resetModules()
  host = await serverHost()
  const said = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'log')].map((line) => line.mockImplementation(() => undefined))
  for (const value of ['second', 'third']) songstress.commands.register('commands-add', () => ({ value }))
  expect(await host.run('commands-add', { a: 1, b: 2 })).toEqual({ value: 'third' })
  expect(said.flatMap((line) => line.mock.calls.map(([text]) => String(text))).filter((text) => text.includes('"commands-add" again'))).toHaveLength(1)
  for (const line of said) line.mockRestore()
})

async function lessonPage() {
  vi.resetModules()
  const recorded = await onServer('commands-add', 'lesson/commands', RUNS)
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  standIn(host, 'commands-add', 'lesson/commands', recorded)
  return host.mount('page', 'lesson', lessonContext('commands'))
}

it('is done once code got the value and a press ran the command', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('is not done by code alone', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 3), { host })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
