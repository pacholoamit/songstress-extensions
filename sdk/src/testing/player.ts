// This device's player and queue as the mock host answers client code (API
// 0.1.14): read, and asked as the app's own controls are. It is held to the
// apps' own rules, case by case (testdata/data/player-state.json, which the
// apps' tests read too; SPEC.md section 9, "The player is asked, not
// commanded"):
//
// - `play`, `pause`, `next`, `previous` and `seek`, the volume, shuffle,
//   repeat and `queue.add` act on this device's own player at any time.
// - What replaces or reorders what plays needs a person's press (`press()`,
//   or a command the test ran) in the last five seconds: `playSongs`,
//   `queue.remove`, `move` and `clear`. One press covers one `playSongs` or
//   `ui.navigate` and ten other asks, then it is spent. `playSongs` goes with
//   no press only on a queue that holds no song.
// - In a Jam, or while this app follows another device, every ask needs that
//   press, and so does a start while another of the member's devices plays.
//   While it follows, `playSongs` and the queue's edits are not this
//   device's at all.
// - The player's changes are five a second (the volume twenty); more answer
//   `limit-exceeded`.

import type { Destination, PlayerState, QueueState, RepeatMode, Song } from '../api/index'
import { SongstressError } from '../api/common'

/** This device's player as a test sets it up. */
export interface MockPlayer {
  /** The queue, in order. */
  queue?: Song[]
  /** Where the song playing is in `queue`; -1 (left out, with an empty queue) for none. */
  index?: number
  /** Where it is in the song, in seconds. */
  positionS?: number
  /** Whether it plays. */
  playing?: boolean
  /** From 0 to 1; 1 when left out. */
  volume?: number
  /** Whether the queue plays shuffled. */
  shuffle?: boolean
  /** What plays again. */
  repeat?: RepeatMode
  /** The library's songs `playSongs` and `queue.add` may name, beside the queue's. */
  library?: Song[]
  /** The queue's last song played to its end by itself: still the person's queue. */
  ended?: boolean
  /** This app follows another device: its asks reach that device, and `playSongs` and the queue's edits are not this device's. */
  follows?: boolean
  /** The member is in a Jam: its queue and its player are everyone's. */
  jam?: boolean
  /** Another of the member's devices is playing: a start here would stop it. */
  elsewhere?: boolean
}

/** This device's player as it is now, for a test to read. */
export interface MockPlayerState {
  /** The queue's song ids, in order. */
  readonly queue: readonly string[]
  /** The id of the song playing; null for none. */
  readonly song: string | null
  /** Where it is in the song, in seconds. */
  readonly positionS: number
  /** Whether it plays. */
  readonly playing: boolean
  /** From 0 to 1. */
  readonly volume: number
  /** Whether the queue plays shuffled. */
  readonly shuffle: boolean
  /** What plays again. */
  readonly repeat: RepeatMode
}

/** How long a person's press lets code replace what plays or open a page. */
const PRESS_MS = 5000
/** The asks one press covers beside its one replace. */
const PRESS_EDITS = 10
/** How far into a song `previous` starts it again rather than go back. */
const RESTART_S = 3

const invalid = (message: string) => new SongstressError('invalid', message)
const notAvailable = (message: string) => new SongstressError('not-available', message)

/** The songs `queue.add` takes in a minute with no press, and the songs still to come it adds to at most, a press
 * or none (SPEC.md section 9, "The player is asked"). */
const ADDED_A_MINUTE = 500
const TO_COME = 2000

/** A bucket of `size` at once, filled again at `perSecond`, as the apps count: each take is `count` of it, whole or
 * none. */
function bucket(size: number, perSecond: number): (count?: number) => boolean {
  let left = size
  let at = Date.now()
  return (count = 1) => {
    const now = Date.now()
    left = Math.min(size, left + ((now - at) / 1000) * perSecond)
    at = now
    if (left < count) return false
    left -= count
    return true
  }
}

/** The mock's player: its answers, and what a test reads of it. */
export function createPlayer(seed: MockPlayer = {}) {
  const queue = [...(seed.queue ?? [])]
  const known = new Map([...(seed.library ?? []), ...queue].map((song) => [song.id, song]))
  const state = {
    index: seed.ended ? queue.length - 1 : (seed.index ?? (queue.length ? 0 : -1)),
    positionS: seed.positionS ?? 0,
    playing: seed.ended ? false : (seed.playing ?? false),
    volume: seed.volume ?? 1,
    shuffle: seed.shuffle ?? false,
    repeat: seed.repeat ?? ('off' as RepeatMode),
  }
  const shared = Boolean(seed.jam || seed.follows)
  const press = { at: Number.NEGATIVE_INFINITY, replaced: false, edits: 0 }
  const rate = (perSecond: number) => bucket(perSecond, perSecond)
  const changes = rate(5)
  const volumes = rate(20)
  // player.getState and queue.get together: a page of components mounting at once, then a visualizer's pace.
  const reads = bucket(64, 10)
  const added = bucket(ADDED_A_MINUTE, ADDED_A_MINUTE / 60)
  const navigated: Destination[] = []
  let navigatedAt = Number.NEGATIVE_INFINITY

  // Every ask is counted, carried out or refused, as the apps count them
  // (sandbox/rate.ts): a code that retries a refusal at once meets the limit.
  const counted = (take: () => boolean, what: string) => {
    if (!take()) throw new SongstressError('limit-exceeded', `${what}: more than this app takes in a second`)
  }
  // A person's press, spent on one replace or one of ten other asks.
  const spend = (ask: 'replace' | 'edit', what: string, why: string) => {
    const fresh = Date.now() - press.at < PRESS_MS
    const left = ask === 'replace' ? !press.replaced : press.edits < PRESS_EDITS
    if (!fresh || !left) throw notAvailable(`${what}: ${why}`)
    if (ask === 'replace') press.replaced = true
    else press.edits++
  }
  // One of a fresh press's edits, when it has one left: false, and nothing spent, when not.
  const spendLeft = (): boolean => {
    if (Date.now() - press.at >= PRESS_MS || press.edits >= PRESS_EDITS) return false
    press.edits++
    return true
  }
  const beyondHere = (what: string, starts: boolean) => {
    if (shared) spend('edit', what, 'in a Jam, or while this app follows another device, Songstress does it only right after a person pressed')
    else if (starts && seed.elsewhere) spend('edit', what, "another of the member's devices is playing")
  }
  const sounding = () => state.playing && queue[state.index] !== undefined
  // A place still to come, holding the song named.
  const toCome = (place: unknown, songId: unknown, what: string): number => {
    if (typeof place !== 'number' || !Number.isInteger(place) || place <= state.index || place >= queue.length) {
      throw invalid(`${what} is a place still to come, after the song playing`)
    }
    if (queue[place]?.id !== songId) throw invalid(`the song at place ${place} is not ${String(songId)}: the queue changed`)
    return place
  }
  const songsOf = (ids: unknown): Song[] => {
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500) throw invalid('1 to 500 song ids')
    return ids.flatMap((id) => (typeof id === 'string' && known.has(id) ? [known.get(id) as Song] : []))
  }
  // An edit of what is still to come: never while following, else a press.
  const edit = (what: string) => {
    if (seed.follows) throw notAvailable(`${what}: the queue is the device's this app follows`)
    counted(changes, what)
    spend('edit', what, 'Songstress changes what is still to come only right after a person pressed')
  }
  const goTo = (index: number) => Object.assign(state, { index, positionS: 0, playing: true })

  const transport: Record<string, (...args: never[]) => void> = {
    'player.play': () => {
      beyondHere('player.play', true)
      state.playing = queue.length > 0
    },
    'player.pause': () => {
      beyondHere('player.pause', false)
      state.playing = false
    },
    'player.next': () => {
      beyondHere('player.next', true)
      if (state.index + 1 < queue.length) goTo(state.index + 1)
    },
    'player.previous': () => {
      beyondHere('player.previous', true)
      if (queue.length === 0) return
      goTo(state.positionS > RESTART_S || state.index <= 0 ? Math.max(state.index, 0) : state.index - 1)
    },
    'player.seek': (positionS: number) => {
      if (typeof positionS !== 'number' || !(positionS >= 0)) throw invalid('player.seek takes seconds from the start')
      beyondHere('player.seek', true)
      state.positionS = positionS
    },
  }
  const answers: Record<string, (...args: never[]) => unknown> = {
    'player.getState': (): PlayerState => {
      counted(reads, 'player.getState')
      const song = queue[state.index] ?? null
      return { song, playing: sounding(), positionS: state.positionS, durationS: song?.durationS ?? 0, volume: state.volume, shuffle: state.shuffle, repeat: state.repeat }
    },
    'queue.get': (): QueueState => {
      counted(reads, 'queue.get')
      return { songs: [...queue], index: queue[state.index] ? state.index : -1 }
    },
    ...Object.fromEntries(
      Object.entries(transport).map(([member, act]) => [
        member,
        (...args: never[]) => {
          counted(changes, member)
          act(...args)
        },
      ]),
    ),
    'player.setVolume': (volume: number) => {
      if (typeof volume !== 'number' || !(volume >= 0 && volume <= 1)) throw invalid('a volume is 0 to 1')
      counted(volumes, 'player.setVolume')
      beyondHere('player.setVolume', false)
      state.volume = volume
    },
    'player.setShuffle': (on: boolean) => {
      counted(changes, 'player.setShuffle')
      beyondHere('player.setShuffle', false)
      state.shuffle = on === true
    },
    'player.setRepeat': (mode: RepeatMode) => {
      if (mode !== 'off' && mode !== 'all' && mode !== 'one') throw invalid('repeat is off, all or one')
      counted(changes, 'player.setRepeat')
      beyondHere('player.setRepeat', false)
      state.repeat = mode
    },
    'player.playSongs': (ids: string[], options?: { startIndex?: number }) => {
      const songs = songsOf(ids)
      // The place of one of the songs named, as the apps take it: the song
      // there plays first, among those the library holds.
      const start = options?.startIndex ?? 0
      if (!Number.isInteger(start) || start < 0 || start >= ids.length) throw invalid('startIndex is the place of one of the songs named')
      if (seed.follows) throw notAvailable("playSongs is the device's this app follows")
      counted(changes, 'player.playSongs')
      if (shared || seed.elsewhere || queue.length > 0) {
        spend('replace', 'player.playSongs', 'Songstress replaces the queue only right after a person pressed, or when it holds no song: queue.add(ids) then player.next() plays them after it')
      }
      if (songs.length === 0) return
      queue.splice(0, queue.length, ...songs)
      goTo(Math.max(0, songs.findIndex((song) => song.id === ids[start])))
    },
    'queue.add': (ids: string[], options?: { next?: boolean }) => {
      const songs = songsOf(ids)
      counted(changes, 'queue.add')
      // What is still to come before a press is spent on it: an add refused for it costs no press.
      if (queue.length - Math.max(state.index + 1, 0) + songs.length > TO_COME) {
        throw new SongstressError('limit-exceeded', `queue.add: the queue holds at most ${TO_COME} songs still to come`)
      }
      beyondHere('queue.add', false)
      // Right after a press an add goes uncounted by spending one of its edits (in a Jam, the reach just spent
      // one); else its songs are counted, whole or none.
      if (!shared && !spendLeft() && !added(songs.length)) {
        throw new SongstressError('limit-exceeded', `queue.add: ${ADDED_A_MINUTE} songs a minute with no press`)
      }
      queue.splice(options?.next ? state.index + 1 : queue.length, 0, ...songs)
      if (state.index < 0 && queue.length) state.index = 0
    },
    'queue.remove': (index: number, songId: string) => {
      const place = toCome(index, songId, 'index')
      edit('queue.remove')
      queue.splice(place, 1)
    },
    'queue.move': (from: number, to: number, songId: string) => {
      const place = toCome(from, songId, 'from')
      if (typeof to !== 'number' || !Number.isInteger(to) || to <= state.index || to >= queue.length) {
        throw invalid('to is a place still to come, after the song playing')
      }
      edit('queue.move')
      const [song] = queue.splice(place, 1)
      queue.splice(to, 0, song as Song)
    },
    'queue.clear': () => {
      edit('queue.clear')
      queue.splice(state.index + 1)
    },
    'ui.navigate': (to: Destination) => {
      if (Date.now() - navigatedAt < 1000) throw new SongstressError('limit-exceeded', 'one page a second')
      spend('replace', 'ui.navigate', 'a page opens from code only right after a person pressed')
      navigatedAt = Date.now()
      navigated.push(to)
    },
  }
  return {
    answers,
    navigated: navigated as readonly Destination[],
    /** A person pressed something of the extension's: a fresh press, unspent. */
    press: () => void Object.assign(press, { at: Date.now(), replaced: false, edits: 0 }),
    // What MockPlayerState names, each by name: the mock's own place in the queue is none of it.
    state: (): MockPlayerState => ({
      queue: queue.map((song) => song.id),
      song: queue[state.index]?.id ?? null,
      positionS: state.positionS,
      playing: sounding(),
      volume: state.volume,
      shuffle: state.shuffle,
      repeat: state.repeat,
    }),
  }
}
