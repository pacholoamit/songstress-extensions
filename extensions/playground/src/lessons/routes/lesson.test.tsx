import type { JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { liveWordsOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { commandFor } from './example'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The route is called from outside the
// app: it is called on a mock server first, and in the walk a stand-in answers
// what it answered, what it kept reaching the page as a write of server code's
// does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const kept = () => songstress.storage.get<JsonValue>('lesson/routes', { userId: 'member' })

it('says hello to the name in its path, for the member the session names, and counts the calls', async () => {
  vi.resetModules()
  host = await serverHost()
  expect(await host.request('hello', { params: { name: 'Ana' } })).toEqual({ status: 200, body: { hello: 'Ana', times: 1 } })
  expect(await host.request('hello', { params: { name: 'Bo' } })).toEqual({ status: 200, body: { hello: 'Bo', times: 2 } })
  expect(await kept()).toEqual({ name: 'Bo', times: 2 })
  expect(await songstress.storage.get('lesson/routes', { userId: 'someone else' })).toBeUndefined()
})

it('answers the lessons the member finished', async () => {
  vi.resetModules()
  host = await serverHost()
  expect(await host.request('progress')).toEqual({ status: 200, body: { done: [] } })
  const done = { welcome: { at: '2026-12-01T10:00:00Z', on: 'web' } }
  await songstress.storage.set('progress', { done, met: { welcome: [0] } }, { userId: 'member' })
  expect(await host.request('progress')).toEqual({ status: 200, body: { done: ['welcome'] } })
})

it('shows a command that calls the route under Playground’s prefix with the name typed', () => {
  expect(commandFor('Ana Lou')).toBe(
    'curl -H "Authorization: $SONGSTRESS_TOKEN" "$SONGSTRESS_SERVER/api/songstress/extensions/v1/routes/songstress.playground/hello/Ana%20Lou"',
  )
})

it('is done once the command was copied and a call reached the page', async () => {
  vi.resetModules()
  host = await serverHost()
  const answer = await host.request('hello', { params: { name: 'Ana' } })
  const after = await kept()
  host.remove()

  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('routes'))
  const route = async (method: string, path: string) => {
    expect([method, path]).toEqual(['GET', '/hello/Ana'])
    await app.setStored('lesson/routes', after)
    return answer
  }
  await walk(page, lesson.test.slice(0, 2), { host: app })
  expect(liveWordsOf(page.tree)).toContain(commandFor('Ana'))
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(2), { host: app, route })
  await page.unmount()
})
