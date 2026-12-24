import type { JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { nodesOf, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The upload's command runs on the
// server: it is run on a mock server with the file the app kept, and in the
// app a stand-in keeps what the server's did. The app keeps the file itself,
// in the member's part, where client code reads and deletes it.

let host: MockHost | undefined

afterEach(() => host?.remove())

// A picture, as the app reads a file the person picked: a PNG's first bytes.
const PICTURE = { name: 'Reyna.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) }

async function keptOnTheServer() {
  vi.resetModules()
  const server = await serverHost()
  await server.upload('files-added', [PICTURE], { folder: 'playground/files' })
  const kept = await songstress.storage.get<JsonValue>('lesson/files', { userId: 'member' })
  server.remove()
  return kept
}

async function lessonPage(client = lessonContext('files')) {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('keeps the names of the files the app kept', async () => {
  expect(await keptOnTheServer()).toEqual({ names: ['playground/files/reyna.png'] })
})

it('is done once a picture was kept, drawn and deleted', async () => {
  const kept = await keptOnTheServer()
  const { app, page } = await lessonPage()
  songstress.commands.register('files-added', async () => {
    await app.setStored('lesson/files', kept)
  })
  await walk(page, lesson.test.slice(0, 3), { host: app, files: { 'Reyna.png': PICTURE } })
  expect(nodesOf(page.tree).find((node) => node.type === 'image')).toMatchObject({ source: { file: 'playground/files/reyna.png' } })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3), { host: app })
  expect(app.files()).toEqual([])
  await page.unmount()
})

it('writes a note and reads it back, and reads names as the store does, on a phone too', async () => {
  const { app, page } = await lessonPage(lessonContext('files', PHONE))
  await walk(page, [{ press: 'Write a note' }, { expect: 'text', text: 'Read back: Written by the Files lesson' }])
  expect(app.files().map((file) => file.name)).toEqual(['playground/files/note.txt'])
  expect(wordsOf(page.tree)).toEqual(expect.arrayContaining(['Its type: image/webp', 'As an image: pets/prince.webp', 'As a folder: pets/prince.webp']))
  await walk(page, [{ type: 'A name to check', text: '../secret.png' }, { expect: 'text', text: 'Its type: none, the store refuses it' }])
  expect(wordsOf(page.tree)).toEqual(expect.arrayContaining(['As an image: no, it is no image', 'As a folder: no, the store refuses it']))
  await page.unmount()
})
