import type { JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The hooks are the server's: they are
// told on a mock server, and what they kept reaches the lesson page as a write
// of server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const KEY = 'lesson/server-hooks'
const SONG = { id: 's1', title: 'So What', artist: 'Miles Davis' }
const marked = (userId: string, at = '2026-12-01T20:00:00Z') => ({ userId, favorite: true, at })
const keptFor = (userId: string) => songstress.storage.get<JsonValue>(KEY, { userId })

async function server() {
  vi.resetModules()
  host = await serverHost()
  return host
}

it('keeps what a hook told for a member who opened the lesson, once, and nothing for one who did not', async () => {
  const on = await server()
  await on.run('server-hooks-arm', undefined, { userId: 'ana', source: 'code' })
  await on.emit('onFavorite', { type: 'song', song: SONG }, marked('ana'))
  await on.emit('onFavorite', { type: 'song', song: SONG }, marked('ana'))
  await on.emit('onRating', { type: 'album', album: { id: 'a1', name: 'Kind of Blue', artist: 'Miles Davis' } }, { userId: 'ana', rating: 4, at: '2026-12-01T20:01:00Z' })
  await on.emit('onFavorite', { type: 'song', song: SONG }, marked('bo'))
  expect(await keptFor('ana')).toEqual([
    { at: '2026-12-01T20:01:00Z', line: 'Gave Kind of Blue 4 stars' },
    { at: '2026-12-01T20:00:00Z', line: 'Marked So What' },
  ])
  expect(await keptFor('bo')).toBeUndefined()
})

it('tells what happened to the whole server to each member listening', async () => {
  const on = await server()
  await on.run('server-hooks-arm', undefined, { userId: 'ana', source: 'code' })
  await on.run('server-hooks-arm', undefined, { userId: 'bo', source: 'code' })
  await on.emit('onScanComplete', { startedAt: '2026-12-01T19:00:00Z', finishedAt: '2026-12-01T19:05:00Z', added: 3, changed: 0, removed: 1 })
  const line = { at: '2026-12-01T19:05:00Z', line: 'A scan finished: 3 added, 1 removed' }
  expect([await keptFor('ana'), await keptFor('bo')]).toEqual([[line], [line]])
})

it('forgets, once a day, the members whose 30 minutes ended', async () => {
  const on = await server()
  await on.run('server-hooks-arm', undefined, { userId: 'ana', source: 'code' })
  await songstress.storage.patch(KEY, { bo: '2026-01-01T00:00:00.000Z' })
  const run = await on.runJob('tidy')
  expect(run.progress).toEqual([{ done: 1, total: 1, note: 'Forgot 1 member' }])
  expect(Object.keys((await songstress.storage.get<object>(KEY)) ?? {})).toEqual(['ana'])
  await on.emit('onFavorite', { type: 'song', song: SONG }, marked('bo'))
  expect(await keptFor('bo')).toBeUndefined()
})

it('is done once a mark the server heard reached the page', async () => {
  const on = await server()
  await on.run('server-hooks-arm', undefined, { userId: 'member', source: 'code' })
  await on.emit('onFavorite', { type: 'song', song: SONG }, marked('member'))
  const kept = await keptFor('member')
  on.remove()

  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  songstress.commands.register('server-hooks-arm', () => undefined)
  const page = await app.mount('page', 'lesson', lessonContext('server-hooks'))
  await walk(page, lesson.test.slice(0, 1))
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(1), { host: app, app: { 'heart song': () => app.setStored(KEY, kept) } })
  await page.unmount()
})
