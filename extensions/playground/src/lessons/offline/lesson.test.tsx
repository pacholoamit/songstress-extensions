import type { MockHost, Mounted } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { nodesOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { TEST } from './practice'

// The lesson walked as a person takes it, on a mock app; and the way a
// network switched off and on takes it, which no walk in a real app can.

let host: MockHost

afterEach(() => host.remove())

async function lessonPage(client = lessonContext('offline')) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', client)
}

/** The rows checked as met, in order. */
const metRows = (page: Mounted) =>
  nodesOf(page.tree).flatMap((node) => (node.type === 'row' && JSON.stringify(node.leading ?? null).includes('"success"') ? [String(node.id)] : []))

it('is done once a line was kept and the test’s command copied', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 5), { host })
  expect(showsDone(page.tree)).toBe(false)
  expect(await page.press('Copy the test’s command')).toEqual({ type: 'copy', text: TEST })
  await walk(page, [{ expect: 'done' }], { host })
  await page.unmount()
})

it('says a line written with no way to the server waits here, and that it landed, on a phone too', async () => {
  const page = await lessonPage(lessonContext('offline', PHONE))
  await walk(page, lesson.test.slice(0, 5), { host })
  await host.offline()
  await walk(page, [
    { type: 'A line to keep', text: 'On the train' },
    { submit: 'A line to keep' },
    { expect: 'text', text: 'Kept: On the train' },
    { expect: 'text', text: 'Saved on this device, not on the server yet' },
  ], { host })
  expect(metRows(page)).toEqual(['do-1'])
  await host.reconnect()
  await walk(page, [{ expect: 'text', text: 'Saved on your server' }], { host })
  expect(metRows(page)).toEqual(['do-1', 'do-3'])
  await page.unmount()
})
