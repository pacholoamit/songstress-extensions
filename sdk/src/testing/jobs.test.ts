import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { JobRun, JsonValue } from '../api/index'
import { songstress as server } from '../server'
import { createMockHost, type MockHost } from '../testing'

// The runs a job's code starts (SPEC.md, section 9): which run answers a start, as on a server, and which of them a
// test runs.

interface Start {
  job: string
  input?: JsonValue
  userId?: string
  after?: string
}

interface Row {
  name: string
  open: Start & { state: 'waits' | 'later' | 'runs' }
  ask: Start
  same: boolean
  after?: string
}

const table = JSON.parse(readFileSync(new URL('../../testdata/data/job-starts.json', import.meta.url), 'utf8')) as { most: number; starts: Row[] }

const manifest = {
  permissions: { jobs: { reason: 'Closes each day by itself.' } },
  contributes: {
    jobs: [
      { id: 'sync', title: 'Sync' },
      { id: 'tidy', title: 'Tidy' },
    ],
  },
}

let host: MockHost
const mock = () => (host = createMockHost({ manifest }))
afterEach(() => host.remove())

const start = ({ job, input, userId, after }: Start) => server.jobs.start(job, input, { userId, after })

/** Registers `sync`, each run told to `heard`. */
const heard = (listener: (run: JobRun) => unknown) => server.jobs.register('sync', (run) => void listener(run))

describe('a start is answered as on a server (testdata/data/job-starts.json)', () => {
  it.each(table.starts)('$name', async ({ open, ask, same, after }) => {
    const made = mock()
    const first = await start(open)
    let answered = ''
    if (open.state === 'runs') {
      server.jobs.register(open.job, async () => {
        answered = await start(ask)
      })
      await made.runJob(open.job)
    } else {
      answered = await start(ask)
    }
    expect(answered === first).toBe(same)
    expect(made.started).toHaveLength(same ? 1 : 2)
    if (open.state !== 'runs') expect(made.started[0]?.after).toBe(after)
  })

  it('refuses a run past the most that may wait, and answers what an open run answers', async () => {
    mock()
    const ids = await Promise.all(Array.from({ length: table.most }, (_, n) => server.jobs.start('sync', n + 1)))
    expect(new Set(ids).size).toBe(table.most)
    await expect(server.jobs.start('tidy')).rejects.toMatchObject({ code: 'limit-exceeded' })
    expect(await server.jobs.start('sync', 1)).toBe(ids[0])
    heard(() => undefined)
    await host.runJob('sync')
    await expect(server.jobs.start('tidy')).resolves.toBeTypeOf('string')
  })
})

describe('runJob', () => {
  it('runs what the code started, the first that waits first, each with its input and for its member', async () => {
    const made = mock()
    const seen: unknown[] = []
    heard((run) => seen.push([run.runId, run.input, run.userId]))
    const first = await server.jobs.start('sync', { list: 'a' }, { userId: 'ana' })
    const second = await server.jobs.start('sync', { list: 'b' }, { userId: 'ben' })
    await made.runJob('sync')
    await made.runJob('sync')
    expect(seen).toEqual([
      [first, { list: 'a' }, 'ana'],
      [second, { list: 'b' }, 'ben'],
    ])
    // Once a run ended, the same start is another run.
    expect(await server.jobs.start('sync', { list: 'a' }, { userId: 'ana' })).not.toBe(first)
  })

  it('runs the one the test names, by its input, its member or both', async () => {
    const made = mock()
    heard(() => undefined)
    const ids = [
      await server.jobs.start('sync', 1, { userId: 'ana' }),
      await server.jobs.start('sync', 1, { userId: 'ben' }),
      await server.jobs.start('sync', 2, { userId: 'ben' }),
    ]
    expect((await made.runJob('sync', { input: 2 })).runId).toBe(ids[2])
    expect((await made.runJob('sync', { userId: 'ben' })).runId).toBe(ids[1])
    expect((await made.runJob('sync', { input: 1, userId: 'ana' })).runId).toBe(ids[0])
  })

  it('makes a run of its own for what no waiting run was asked, and leaves those that wait', async () => {
    const made = mock()
    const seen: unknown[] = []
    heard((run) => seen.push([run.input, run.userId]))
    const waits = await server.jobs.start('sync', { list: 'a' }, { userId: 'ana' })
    const own = await made.runJob('sync', { input: { list: 'b' }, userId: 'ana' })
    expect(own.runId).not.toBe(waits)
    expect((await made.runJob('sync')).runId).toBe(waits)
    expect(seen).toEqual([
      [{ list: 'b' }, 'ana'],
      [{ list: 'a' }, 'ana'],
    ])
    expect(made.started.map((run) => run.runId)).toEqual([waits])
  })

  it('answers a start of the same as a run of its own with that run, until it ends', async () => {
    const made = mock()
    const ends: (() => void)[] = []
    server.jobs.register('sync', () => new Promise<void>((end) => void ends.push(end)))
    const one = made.runJob('sync')
    const other = made.runJob('sync', { userId: 'ana' })
    await Promise.resolve()
    const running = [await server.jobs.start('sync'), await server.jobs.start('sync', undefined, { userId: 'ana' })]
    expect(made.started).toEqual([])
    for (const end of ends) end()
    expect([(await one).runId, (await other).runId]).toEqual(running)
    expect(await server.jobs.start('sync')).not.toBe(running[0])
  })
})
