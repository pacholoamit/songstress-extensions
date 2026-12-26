import { SongstressError } from '../api/common'
import { LIST_PACE } from '../limits'
import { sandbox } from '../ui/runtime/globals'

// The reads an app paces before they leave it (the apps' sandbox/lists.ts), paced here as an app paces them: the
// catalogue's lists, a song's lyrics, the member's history and top, and the extension's own files read and listed.

const LISTS: ReadonlySet<string> = new Set([
  'library.listSongs',
  'library.listAlbums',
  'library.listArtists',
  'library.listGenres',
  'library.listPlaylists',
  'library.getLyrics',
  'listening.history',
  'listening.top',
  'storage.files.read',
  'storage.files.list',
])
/** Those reads asked at once and then a second, and out at once; how long one has, its wait counted. */
const { atOnce: BURST, perSecond: A_SECOND, out: OUT } = LIST_PACE
const LIST_MS = LIST_PACE.seconds * 1000

type Answer = (...args: never[]) => unknown

/** The turns of one client's lists: first come first served, each once the pace has one and a place is free. */
class Turns {
  private left: number = BURST
  private at = Date.now()
  private out = 0
  private readonly queue: (() => void)[] = []
  private refill: unknown

  /** Queues `start`; the function that takes it back unstarted, or frees its place once it has run. */
  join(start: () => void): { leave(): void; done(): void } {
    this.queue.push(start)
    this.give()
    return {
      leave: () => {
        this.queue.splice(this.queue.indexOf(start), 1)
        this.give()
      },
      done: () => {
        this.out -= 1
        this.give()
      },
    }
  }

  private give(): void {
    const now = Date.now()
    this.left = Math.min(BURST, this.left + ((now - this.at) / 1000) * A_SECOND)
    this.at = now
    let start: (() => void) | undefined
    while (this.out < OUT && this.left >= 1 && (start = this.queue.shift())) {
      this.left -= 1
      this.out += 1
      start()
    }
    sandbox.clearTimeout(this.refill)
    // Only the pace holds the next back: it goes once the pace has one.
    const paced = this.queue.length > 0 && this.out < OUT
    this.refill = paced ? sandbox.setTimeout(() => this.give(), Math.ceil(((1 - this.left) * 1000) / A_SECOND)) : undefined
  }
}

/** In an app, LISTS twenty at once, then four a second, two out at once at most: one past either waits its turn, and
 * each has twenty seconds from when it was asked, its wait counted, then `limit-exceeded` says so. */
export function paceLists(answers: Record<string, Answer>): void {
  const turns = new Turns()
  for (const name of LISTS) {
    const read = answers[name]
    if (read) answers[name] = (...args: unknown[]) => inTurn(turns, name, () => (read as (...given: unknown[]) => unknown)(...args))
  }
}

async function inTurn(turns: Turns, name: string, read: () => unknown): Promise<unknown> {
  let ran = false
  let timer: unknown
  const late = new Promise<never>((_, reject) => {
    timer = sandbox.setTimeout(() => {
      const waited = ran ? '' : ', all of them waiting its turn behind the extension’s other lists'
      reject(new SongstressError('limit-exceeded', `${name}: no answer in ${LIST_MS / 1000} seconds${waited}`))
    }, LIST_MS)
  })
  let go = () => {}
  const started = new Promise<void>((resolve) => {
    go = () => {
      ran = true
      resolve()
    }
  })
  const turn = turns.join(go)
  try {
    await Promise.race([started, late])
    return await Promise.race([read(), late])
  } finally {
    sandbox.clearTimeout(timer)
    if (ran) turn.done()
    else turn.leave()
  }
}
