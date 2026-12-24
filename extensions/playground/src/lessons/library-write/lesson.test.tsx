import type { Song } from 'songstress/client'
import { songstress } from 'songstress/server'
import { createMockHost, type MockHost, type MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, clientHost, lessonContext, onServer, PHONE, serverHost, standIn } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { WORDS } from '../../kit/words'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { heartAndRate } from './marks'
import type { Step } from './server'

// The lesson walked as a person takes it. Every write runs on the server in
// the member's name: each is run on a mock server holding a library, and in
// the app a stand-in answers and keeps what the server's did. The server's
// own test reads the library it changed.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONGS: Song[] = [
  { id: 's1', title: 'So What', artist: 'Miles Davis' },
  { id: 's2', title: 'Blue in Green', artist: 'Miles Davis' },
  { id: 's3', title: 'Naima', artist: 'John Coltrane' },
]
const OTHERS = { id: 'p9', name: 'Road trip', ownerId: 'member', songIds: ['s1', 's2'] }
const LIBRARY: MockHostOptions['library'] = { songs: SONGS, playlists: [OTHERS] }
const steps = (...names: Step[]) => names.map((step) => ({ input: { step } }))

it('refuses a step it does not have, never running a name every object inherits', async () => {
  vi.resetModules()
  const server = await serverHost({ library: LIBRARY })
  host = server
  for (const step of ['constructor', '__proto__', 'toString']) {
    await expect(server.run('library-write', { step })).rejects.toThrow(`library-write has no step ${step}`)
  }
  expect(await songstress.storage.get('lesson/library-write')).toBeUndefined()
  expect(await songstress.storage.get('playlists')).toBeUndefined()
})

it('changes only the playlist it makes, and deletes it', async () => {
  vi.resetModules()
  const server = await serverHost({ library: LIBRARY })
  host = server
  const run = async (step: Step) => {
    await server.run('library-write', { step })
    return songstress.storage.get<{ said: string }>('lesson/library-write', { userId: 'member' })
  }
  expect((await run('move'))?.said).toBe('Make “Playground practice” first')
  expect((await run('make'))?.said).toBe('Made “Playground practice”')
  expect(server.library.playlists.at(-1)).toMatchObject({ name: 'Playground practice', ownerId: 'member', public: false, songIds: [] })
  expect((await run('add'))?.said).toBe('Added 2 songs')
  expect((await run('move'))?.said).toBe('Moved “Naima” to the top')
  expect(server.library.playlists.at(-1)?.songIds).toEqual(['s3', 's2'])
  expect((await run('describe'))?.said).toBe('Said where it came from')
  expect((await run('remove'))?.said).toBe('Took “Naima” out')
  expect(server.library.playlists.at(-1)).toMatchObject({ description: 'Made by Playground’s In your name lesson.', songIds: ['s2'] })
  expect((await songstress.storage.get('playlists')) as unknown).toEqual({ member: 'mock-playlist-1' })
  expect((await run('delete'))?.said).toBe('Deleted “Playground practice”')
  expect(server.library.playlists).toEqual([{ ...OTHERS, songIds: ['s1', 's2'] }])
  expect(await songstress.storage.get('playlists')).toEqual({})
})

it('never makes a second one after the lesson was started again, and refuses a move the playlist no longer fits', async () => {
  vi.resetModules()
  let server: MockHost | undefined
  // Their own playlist's songs, as the server reads them with their yes.
  const read = (id: string) => (server?.library.playlists.find((playlist) => playlist.id === id)?.songIds ?? []).map((songId) => SONGS.find((song) => song.id === songId))
  server = await serverHost({ library: LIBRARY, answers: { 'library.getPlaylistSongs': read } })
  host = server
  const kept = () => songstress.storage.get('lesson/library-write', { userId: 'member' })
  await server.run('library-write', { step: 'make' })
  await server.run('library-write', { step: 'add' })
  await songstress.storage.delete('lesson/library-write', { userId: 'member' })
  await server.run('library-write', { step: 'make' })
  expect(server.library.playlists.filter((playlist) => playlist.name === 'Playground practice')).toHaveLength(1)
  expect(await kept()).toMatchObject({ said: '“Playground practice” is there already', songs: [{ title: 'Blue in Green' }, { title: 'Naima' }] })
  // The member reorders it in the app: the lesson's move names a song no longer there, and is refused.
  server.library.playlists.at(-1)?.songIds?.reverse()
  await server.run('library-write', { step: 'move' })
  expect(await kept()).toMatchObject({ said: expect.stringMatching(/^Songstress refused it: /) })
})

it('deletes each member’s practice playlist when Playground is uninstalled', async () => {
  vi.resetModules()
  const server = await serverHost({ library: LIBRARY })
  host = server
  await server.run('library-write', { step: 'make' })
  await server.emit('onUninstall', { version: '1.0.0', at: '2026-12-11T00:00:00Z' })
  expect(server.library.playlists.map((playlist) => playlist.name)).toEqual(['Road trip'])
})

it('is done once the playlist was made, filled, changed in order and deleted', async () => {
  vi.resetModules()
  const recorded = await onServer('library-write', 'lesson/library-write', steps('make', 'add', 'move', 'delete'), { library: LIBRARY })
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'library-write', 'lesson/library-write', recorded)
  const page = await app.mount('page', 'lesson', lessonContext('library-write'))
  await walk(page, [{ expect: 'text', text: 'No practice playlist of yours now' }, ...lesson.test.slice(0, 6)], { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(6), { host: app })
  await page.unmount()
})

it('asks for the member’s yes when it may not write, and keeps the buttons, on a phone too', async () => {
  vi.resetModules()
  const recorded = await onServer('library-write', 'lesson/library-write', steps('make'), { library: { ...LIBRARY, yes: { member: ['library.read'] } } })
  expect(recorded[0]?.kept).toMatchObject({ refused: 'library.write' })
  const app = clientHost()
  host = app
  // The member has not said yes to library.write: host.permissions answers ask-member.
  app.setGranted(allBut('library.write'), { userId: 'member' })
  vi.resetModules()
  await import('../../client')
  standIn(app, 'library-write', 'lesson/library-write', recorded)
  const page = await app.mount('page', 'lesson', lessonContext('library-write', PHONE))
  await walk(page, [{ expect: 'text', text: 'This lesson needs your yes' }, { press: 'Make “Playground practice”' }, { expect: 'text', text: WORDS.notYet }], { host: app })
  expect(wordsOf(page.tree)).toContain('Make “Playground practice”')
  await page.unmount()
})

it('hearts and rates as its shown code says, on a server that asks for it', async () => {
  host = createMockHost({ side: 'server', manifest: { permissions: { 'library.write': {} } }, library: LIBRARY })
  await heartAndRate('s1', 'member')
  expect(host.library.favorites).toEqual({ member: ['song:s1'] })
  expect(host.library.ratings).toEqual({ member: { 'song:s1': 5 } })
})
