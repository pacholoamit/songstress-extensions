import type { JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, clientHost, lessonContext, serverHost } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The job runs on the server: its
// start and its three slices are run on a mock server first, and in the app
// the start stands in for them, each place the job kept reaching the page as
// a write of server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const read = () => songstress.storage.get<JsonValue>('lesson/jobs', { userId: 'member' })

/** The start, then each slice, on a mock server: what each kept. */
async function onTheServer() {
  vi.resetModules()
  host = await serverHost()
  const outcome = await host.run('jobs-start', undefined, { source: 'action' })
  const kept: (JsonValue | undefined)[] = [await read()]
  const runs = []
  for (let slice = 1; slice <= 3; slice += 1) {
    runs.push(await host.runJob('jobs-practice', { userId: 'member' }))
    kept.push(await read())
  }
  const started = host.started
  host.remove()
  return { outcome, started, runs, kept }
}

it('starts the job for the member, and runs it in three slices', async () => {
  const { outcome, started, runs, kept } = await onTheServer()
  expect(outcome).toEqual({ action: { type: 'toast', message: 'Started' } })
  expect(started).toMatchObject([{ job: 'jobs-practice', userId: 'member' }])
  expect(runs.map((run) => run.progress)).toEqual([1, 2, 3].map((done) => [{ done, total: 3, note: `Slice ${done} of 3` }]))
  expect(runs.map((run) => run.again)).toEqual([{ after: '2s' }, { after: '2s' }, undefined])
  expect(kept).toEqual([{ slice: 0 }, { slice: 1 }, { slice: 2 }, { slice: 3 }])
})

it('tells a member whose start another member’s run answered that it is ahead of theirs', async () => {
  vi.resetModules()
  // Songstress answers a start while the job's run is going with that run's id.
  host = await serverHost({ answers: { 'jobs.start': () => 'run-1' } })
  await host.run('jobs-start', undefined, { userId: 'ana', source: 'action' })
  const second = await host.run('jobs-start', undefined, { userId: 'bo', source: 'action' })
  expect(second).toEqual({ action: { type: 'toast', message: 'Another run is ahead' } })
  expect(await songstress.storage.get('lesson/jobs', { userId: 'bo' })).toEqual({ slice: 0, ahead: true })
  expect(await songstress.storage.get('lesson/jobs', { userId: 'ana' })).toEqual({ slice: 0 })
  // Ana, starting again her own run, is not told so.
  expect(await host.run('jobs-start', undefined, { userId: 'ana', source: 'action' })).toEqual({ action: { type: 'toast', message: 'Started' } })
})

it('keeps nothing on a start the admin has not allowed jobs for, so the page shows no start that never came', async () => {
  vi.resetModules()
  host = await serverHost({ granted: allBut('jobs') })
  const outcome = await host.run('jobs-start', undefined, { source: 'action' })
  expect(outcome).toEqual({ action: { type: 'toast', message: 'An admin allows jobs first' } })
  expect(host.started).toEqual([])
  expect(await read()).toBeUndefined()
})

it('does nothing on a run no member started', async () => {
  vi.resetModules()
  host = await serverHost()
  const run = await host.runJob('jobs-practice')
  expect(run.progress).toEqual([])
  expect(await read()).toBeUndefined()
})

/** The lesson page in an app, its start standing in for the server's job. */
async function lessonPage(slices: number) {
  const { kept } = await onTheServer()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  songstress.commands.register('jobs-start', async () => {
    for (const place of kept.slice(0, slices + 1)) await app.setStored('lesson/jobs', place)
    return { action: { type: 'toast', message: 'Started' } }
  })
  return app.mount('page', 'lesson', lessonContext('jobs'))
}

it('is done once the job it started kept its last slice', async () => {
  const page = await lessonPage(3)
  await walk(page, [{ expect: 'text', text: 'Not started' }, ...lesson.test], { host })
  await page.unmount()
})

it('is not done while the job is under way', async () => {
  const page = await lessonPage(2)
  await walk(page, [{ press: 'Start the practice job' }, { expect: 'text', text: 'Slice 2 of 3' }], { host })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('says so on the page when another member’s run is ahead', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('jobs'))
  await app.setStored('lesson/jobs', { slice: 0, ahead: true })
  await walk(page, [{ expect: 'text', text: 'Another member’s run is ahead: start again when it ends' }])
  await page.unmount()
})
