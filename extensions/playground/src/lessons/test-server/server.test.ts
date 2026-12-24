import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { TESTS } from './tests'

// Playground's own server entry, on a mock server given its manifest.
async function server() {
  const host = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  await import('../../server')
  return host
}

it(TESTS.job, async () => {
  const host = await server()
  await host.run('jobs-start', undefined, { userId: 'ana' })
  // What the code started: the job, its input and its member.
  expect(host.started).toMatchObject([{ job: 'jobs-practice', userId: 'ana' }])
  // One run, as Songstress makes it: what it told Activity, and
  // whether it asked to run again.
  const run = await host.runJob('jobs-practice', { userId: 'ana' })
  expect(run.progress).toEqual([{ done: 1, total: 3, note: 'Slice 1 of 3' }])
  expect(run.again).toEqual({ after: '2s' })
  host.remove()
})

it(TESTS.route, async () => {
  const host = await server()
  // A signed-in member's request, with the route's declared method.
  const answer = await host.request('hello', {
    params: { name: 'Ana' }, userId: 'ana',
  })
  expect(answer).toEqual({ status: 200, body: { hello: 'Ana', times: 1 } })
  host.remove()
})
