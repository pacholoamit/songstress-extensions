import type { JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The command and the live page are
// the server's: they run on a mock server, which records what it posted, and
// in the app a stand-in keeps what the server kept and hands over its post,
// as the app hands a message to the client code that listens.

let host: MockHost | undefined

afterEach(() => host?.remove())

const kept = () => songstress.storage.get<JsonValue>('lesson/live', { userId: 'member' })

/** The server's side: a post, the page opened, drawn again, then a post from it, after which the app draws it again. */
async function onTheServer() {
  vi.resetModules()
  host = await serverHost()
  await host.run('live-post', undefined, { source: 'action' })
  const posted = await kept()
  const posts = [...host.posts]
  const page = await host.mount('page', 'live')
  const opened = await kept()
  const first = wordsOf(page.tree)
  // The press hands back its refresh, and the page is drawn again, as the app draws it.
  const again = await page.press('Draw it again')
  const drawn = await kept()
  const words = wordsOf(page.tree)
  const post = await page.press('Post from here')
  if (post?.type === 'invoke') await host.run(post.command, post.input, { source: 'action' })
  const after = wordsOf(page.tree)
  host.remove()
  return { posted, posts, opened, first, again, drawn, words, post, after }
}

it('posts a signal and keeps the count, and the page counts its renders', async () => {
  const server = await onTheServer()
  expect(server.posts).toEqual([{ userId: 'member', message: { posts: 1 } }])
  expect(server.posted).toEqual({ renders: 0, posts: 1 })
  expect(server.first).toEqual(['Renders so far: 1', 'Posts: 1', 'Draw it again', 'Post from here'])
  expect(server.again).toEqual({ type: 'refresh' })
  expect(server.words[0]).toBe('Renders so far: 2')
  expect(server.drawn).toEqual({ renders: 2, posts: 1 })
  // A post from the page: the command ends, and the page is drawn once more, with it.
  expect(server.post).toEqual({ type: 'invoke', command: 'live-post' })
  expect(server.after.slice(0, 2)).toEqual(['Renders so far: 3', 'Posts: 2'])
})

it('is done once a post was heard and the page drawn twice', async () => {
  const server = await onTheServer()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  songstress.commands.register('live-post', async () => {
    await app.setStored('lesson/live', server.posted)
    for (const post of server.posts) await app.emit('onMessage', post.message)
  })
  const page = await app.mount('page', 'lesson', lessonContext('live'))
  await walk(page, [{ expect: 'text', text: 'Nothing heard yet' }])
  await walk(page, lesson.test.slice(0, 2), { host: app })
  expect(app.calls.filter((call) => call.member === 'ui.refresh').map((call) => call.args[0])).toEqual([{ page: 'live' }])
  expect(await page.press('Open the live page')).toEqual({ type: 'navigate', to: { page: 'live' }, present: 'sheet' })
  await app.setStored('lesson/live', server.opened)
  await walk(page, [{ expect: 'text', text: 'The live page has rendered once' }])
  expect(showsDone(page.tree)).toBe(false)
  await app.setStored('lesson/live', server.drawn)
  await walk(page, lesson.test.slice(4), { host: app })
  await page.unmount()
})

it('stops listening when the person leaves, on a phone too', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('live', PHONE))
  await page.unmount()
  await expect(app.emit('onMessage', { posts: 1 })).rejects.toThrow('Nothing listens to onMessage')
})
