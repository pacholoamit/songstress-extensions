import { MOUNT_INTERVAL, MOUNT_LIMIT } from 'songstress/ui'
import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app: its steps are the
// ones the web app's and the phones' tests take too.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

it('is done once the metronome ticked and its cleanup ran', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('effects'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('works the interval out from the tempo, and starts again when it changes', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('effects'))
  expect(wordsOf(page.tree)).toContain('One every 500 ms, drawn at most every 33 ms')
  await page.change('Tempo', 240)
  expect(wordsOf(page.tree)).toContain('One every 250 ms, drawn at most every 33 ms')
  await page.change('Tick', true)
  await walk(page, [{ wait: '1 tick', seconds: 2 }])
  await page.change('Tempo', 60)
  await walk(page, [{ expect: 'text', text: 'Cleaned up once' }])
  await page.unmount()
})

it('says the numbers the SDK holds', () => {
  expect(MOUNT_INTERVAL).toBe(33)
  expect(MOUNT_LIMIT).toBe(16)
  expect(lesson.explain.join(' ')).toContain(`${MOUNT_INTERVAL} ms`)
  expect(lesson.explain.join(' ')).toContain(`${MOUNT_LIMIT} mounts`)
})
