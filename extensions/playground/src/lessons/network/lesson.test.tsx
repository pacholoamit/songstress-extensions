import type { MockHost, MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, serverHost, standIn } from '../../kit/testing'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. Its commands run on the server: they
// are run on a mock server whose network answers the file, and in the app
// stand-ins answer what they did.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** The one file the lesson fetches. */
const FILE = 'https://songstress.app/manifest.webmanifest'

const SITE: MockHostOptions['fetch'] = (url) => (url === FILE ? { body: JSON.stringify({ name: 'Songstress', short_name: 'Songstress' }) } : { status: 404 })

it('fetches the one file from songstress.app, asking for JSON, and answers the name in it', async () => {
  vi.resetModules()
  host = await serverHost({ fetch: SITE })
  expect(await host.run('network-fetch')).toEqual({ value: 'Songstress' })
  expect(host.requests.map((request) => request.url)).toEqual([FILE])
  expect(JSON.stringify(host.requests[0]?.request.headers)).toContain('application/json')
})

it('answers null when the file is not there', async () => {
  vi.resetModules()
  host = await serverHost({ fetch: () => ({ status: 404 }) })
  expect(await host.run('network-fetch')).toEqual({ value: null })
})

it('signs a message with the practice key, as HMAC-SHA256 in hex', async () => {
  vi.resetModules()
  host = await serverHost()
  // HMAC-SHA256 of "Hello" under "practice key", as any HMAC library works it out.
  const hex = 'c2c8187242e4a88ff913ac19ba0873ae4b321bce3c6b369126ecf3f1d7642005'
  expect(await host.run('network-sign', { message: 'Hello' })).toEqual({ value: hex })
})

it('is done once the file was fetched and a message signed', async () => {
  vi.resetModules()
  const fetched = await onServer('network-fetch', 'lesson/network', [{}], { fetch: SITE })
  vi.resetModules()
  const signed = await onServer('network-sign', 'lesson/network', [{ input: { message: 'Hello' } }])
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  standIn(host, 'network-fetch', 'lesson/network', fetched)
  standIn(host, 'network-sign', 'lesson/network', signed)
  const page = await host.mount('page', 'lesson', lessonContext('network'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})
