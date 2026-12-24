// What an entry hands Songstress to carry out later or elsewhere, kept by the
// mock host for a test to read: a job's run queued with `jobs.start`, and a
// message to a member's open apps with `ui.post`. Each is held to what a real
// server refuses.

import type { ForUser, JobStartOptions, JsonValue } from '../api/index'
import { SongstressError } from '../api/common'
import { utf8Length } from '../manifest/scan'
import { crossed, type Declared, type OpenRuns } from './work'

/** A run `jobs.start` queued, as the mock host keeps it. */
export interface MockStartedJob {
  /** The job's id. */
  readonly job: string
  /** The run's id, as `jobs.start` resolved to it. */
  readonly runId: string
  /** Its input, as the JSON it becomes. */
  readonly input?: JsonValue
  /** How long it waits first (`10m`), when the code said. */
  readonly after?: string
  /** The member who asked for it, when the code named one. */
  readonly userId?: string
}

/** A message `ui.post` sent to a member's open apps, as the JSON it becomes. */
export interface MockPost {
  /** The member whose apps hear it. */
  readonly userId: string
  /** The message. */
  readonly message: JsonValue
}

/** Whether the manifest lists a hook for a side; true when no manifest was given. */
export type Lists = (side: 'server' | 'client', hook: string) => boolean

/** How long a run may wait first: a number and s, m, h or d, a week at most. */
const AFTER = /^([1-9]\d*)([smhd])$/
const SECONDS = { s: 1, m: 60, h: 3600, d: 86_400 } as const
const WEEK = 7 * 86_400

/** The most a message may be, as JSON. */
const MESSAGE_BYTES = 16 * 1024

function heldAfter(after: string | undefined): void {
  if (after === undefined) return
  const [, count, unit] = AFTER.exec(after) ?? []
  if (count && unit && Number(count) * SECONDS[unit as keyof typeof SECONDS] <= WEEK) return
  throw new SongstressError('invalid', `jobs.start's after is a number and s, m, h or d, a week at most (10m, 6h): not ${after}.`)
}

/** The two answers and what they keep. */
export function createSent(declared: Declared, lists: Lists) {
  const started: MockStartedJob[] = []
  const posts: MockPost[] = []
  // Each job's open run by its id (waiting or running), and the waiting ones.
  const open = new Map<string, string>()
  const waiting = new Map<string, MockStartedJob>()
  const runs: OpenRuns = {
    take(job) {
      const run = waiting.get(job)
      waiting.delete(job)
      return run
    },
    running(job, runId) {
      open.set(job, runId)
      // Only its own: a run of the job started beside it holds the job's place until it ends.
      return () => {
        if (open.get(job) === runId) open.delete(job)
      }
    },
  }
  const answers = {
    'jobs.start': (id: string, input?: unknown, options: JobStartOptions = {}) => {
      declared('jobs', id)
      heldAfter(options.after)
      const json = input === undefined ? undefined : (crossed(input) as JsonValue)
      // A job already waiting or running is not queued twice: its run's id is the answer (SPEC.md section 9).
      const held = open.get(id)
      if (held !== undefined) return held
      const run: MockStartedJob = {
        job: id,
        runId: `queued-${started.length + 1}`,
        ...(json === undefined ? {} : { input: json }),
        ...(options.after === undefined ? {} : { after: options.after }),
        ...(options.userId === undefined ? {} : { userId: options.userId }),
      }
      started.push(run)
      open.set(id, run.runId)
      waiting.set(id, run)
      return run.runId
    },
    'ui.post': (message: unknown, user?: ForUser) => {
      if (!user?.userId) throw new SongstressError('invalid', 'ui.post names the member whose apps hear it, as { userId }.')
      if (!lists('client', 'onMessage')) throw new SongstressError('invalid', 'The client code lists no onMessage under hooks.client: nothing would hear it.')
      const json = crossed(message) as JsonValue
      if (utf8Length(JSON.stringify(json)) > MESSAGE_BYTES) {
        throw new SongstressError('limit-exceeded', 'A message is 16 KiB of JSON at most.')
      }
      posts.push({ userId: user.userId, message: json })
    },
  }
  return { answers, runs, started: started as readonly MockStartedJob[], posts: posts as readonly MockPost[] }
}
