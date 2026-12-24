import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app. The server's
// command is loaded on the same mock, so client code's `execute` reaches it
// as it reaches the server in an app.

let host: MockHost
let log: ReturnType<typeof vi.spyOn>

beforeEach(async () => {
  log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  await import('./server')
})

afterEach(() => {
  host.remove()
  log.mockRestore()
})

it('is done once a line was written on each side', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('debugging'))
  await walk(page, lesson.test, { host })
  expect(log).toHaveBeenCalledWith('A line from the Logs lesson, written in this app')
  expect(log).toHaveBeenCalledWith(expect.stringMatching(/^A line from the Logs lesson, written at \d{4}-/))
  await page.unmount()
})
