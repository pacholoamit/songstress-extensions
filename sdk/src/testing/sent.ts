// What an entry hands Songstress to carry out later or elsewhere, kept by the
// mock host for a test to read: a job's run queued with `jobs.start`, and a
// message to a member's open apps with `ui.post`. Each is held to what a real
// server refuses.

import type { ForUser, JobStartOptions, JsonValue } from '../api/index'
import { SongstressError } from '../api/common'
import { LIMITS } from '../limits'
import { utf8Length } from '../manifest/scan'
import { sameJson } from '../mergePatch'
import { createPace } from './pace'
import { crossed, type AskedRun, type Declared, type OpenRuns } from './work'

/** A run `jobs.start` queued, as the mock host keeps it. */
export interface MockStartedJob {
  /** The job's id. */
  readonly job: string
  /** The run's id, as `jobs.start` resolved to it. */
  readonly runId: string
  /** Its input, as the JSON it becomes. */
  readonly input?: JsonValue
  /** How long it waits first (`10m`), when the code said: the sooner, once it was started again. */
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

/** How long a run may wait first: a number and s, m, h or d, 366 days at most. */
const AFTER = /^([1-9]\d*)([smhd])$/
const SECONDS = { s: 1, m: 60, h: 3600, d: 86_400 } as const

/** What crosses as JSON, held to `most` bytes of it. */
function heldJson(value: unknown, most: number, what: string): JsonValue {
  const json = crossed(value) as JsonValue
  if (utf8Length(JSON.stringify(json)) <= most) return json
  throw new SongstressError('limit-exceeded', `${what} is ${most / 1024} KiB of JSON at most.`)
}

/** A wait in seconds, held to what a server takes; none when none is given. */
function heldAfter(after: string | undefined): number {
  if (after === undefined) return 0
  const [, count, unit] = AFTER.exec(after) ?? []
  const seconds = count && unit ? Number(count) * SECONDS[unit as keyof typeof SECONDS] : Number.POSITIVE_INFINITY
  if (seconds <= LIMITS.jobWaitSeconds) return seconds
  throw new SongstressError('invalid', `jobs.start's after is a number and s, m, h or d, 366 days at most (10m, 6h): not ${after}.`)
}

/** Whether two runs were asked the same: the same job and JSON, for the same member or both for nobody. */
const askedTheSame = (one: AskedRun, other: AskedRun): boolean =>
  one.job === other.job && one.userId === other.userId && sameJson(one.input ?? null, other.input ?? null)

/** The two answers and what they keep. */
export function createSent(declared: Declared, lists: Lists) {
  const started: MockStartedJob[] = []
  const posts: MockPost[] = []
  const paced = createPace(LIMITS.postsPerMinute)
  // What waits of `started`, by its run's id, and what runs now.
  const waiting = new Set<string>()
  const running = new Set<AskedRun>()
  const runs: OpenRuns = {
    waits: (job, named) =>
      started.find(
        (run) =>
          waiting.has(run.runId) &&
          run.job === job &&
          (named.input === undefined || sameJson(run.input ?? null, named.input)) &&
          (named.userId === undefined || run.userId === named.userId),
      ),
    runs(run) {
      waiting.delete(run.runId)
      running.add(run)
      return () => void running.delete(run)
    },
    drop() {
      waiting.clear()
      running.clear()
    },
  }
  /** The run that waits, brought forward when it is asked for sooner now. */
  const broughtForward = (run: MockStartedJob, after: string | undefined): string => {
    if (heldAfter(after) < heldAfter(run.after)) {
      const { after: _later, ...asked } = run
      started[started.indexOf(run)] = after === undefined ? asked : { ...asked, after }
    }
    return run.runId
  }
  const answers = {
    'jobs.start': (id: string, input?: unknown, options: JobStartOptions = {}) => {
      declared('jobs', id)
      heldAfter(options.after)
      const json = input === undefined ? null : heldJson(input, LIMITS.jobInputBytes, "A job's input")
      const run: MockStartedJob = {
        job: id,
        runId: `queued-${started.length + 1}`,
        // null is no input, as a server reads it.
        ...(json === null ? {} : { input: json }),
        ...(options.after === undefined ? {} : { after: options.after }),
        ...(options.userId === undefined ? {} : { userId: options.userId }),
      }
      // A start that asks what an open run was asked is that run (SPEC.md section 9; testdata/data/job-starts.json).
      const runsNow = [...running].find((other) => askedTheSame(other, run))
      if (runsNow) return runsNow.runId
      const waits = started.find((other) => waiting.has(other.runId) && askedTheSame(other, run))
      if (waits) return broughtForward(waits, options.after)
      if (waiting.size >= LIMITS.jobRunsWaiting) {
        throw new SongstressError('limit-exceeded', `${LIMITS.jobRunsWaiting} runs wait already, and no more may: start another once some have run.`)
      }
      started.push(run)
      waiting.add(run.runId)
      return run.runId
    },
    'ui.post': (message: unknown, user?: ForUser) => {
      if (!user?.userId) throw new SongstressError('invalid', 'ui.post names the member whose apps hear it, as { userId }.')
      if (!lists('client', 'onMessage')) throw new SongstressError('invalid', 'The client code lists no onMessage under hooks.client: nothing would hear it.')
      const json = heldJson(message, LIMITS.postBytes, 'A message')
      if (!paced(user.userId)) throw new SongstressError('limit-exceeded', `${LIMITS.postsPerMinute} messages a minute for one member, at most`)
      posts.push({ userId: user.userId, message: json })
    },
  }
  return { answers, runs, started: started as readonly MockStartedJob[], posts: posts as readonly MockPost[] }
}
