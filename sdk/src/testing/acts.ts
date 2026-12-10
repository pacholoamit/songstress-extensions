// What the mock app carries out of an action a mounted target's press,
// change or submit gave back, as the apps carry it out (packages/app's
// drawn/runAction.ts and ui/playable.ts), so a test reads what it did on the
// mock and its code hears the hooks the app tells after it, none told by hand:
//
// - `play`: the songs it names play from the first, the queue replaced.
// - `queue`: they join what is still to come, next or last; what plays is
//   never touched. Then the app tells onTrackChange and onPlay when the song
//   playing changed or started, and onQueueChange, as after code's own
//   asks of the player (player.ts tells them, for both).
// - `navigate`: the page opens (`host.navigated`).
// - `refresh`: the target renders again.
// - `confirm`: answered yes; its action is carried out.
//
// The rest is handed back only: `invoke` (the test runs the command,
// `host.run`), `openUrl`, `copy`, `share`, `toast` and `notify` (the
// device's own), `pick`, `input` and `upload` (a person's answer,
// `host.upload`). One that names a command, handed back by a target its
// server entry renders, is owed what an app does once that command ends
// (API 0.1.17, testdata/data/redraws.json): when the test has run it, the
// target renders again, unless what it answered opens a page.

import type { Action, CommandOutcome, Destination, Playable, Song } from '../api/index'
import { HOST_KEY } from '../host'
import type { MockPlaylist } from './library'

/** The most songs one action plays or queues, as the apps take them. */
const MAX_SONGS = 500

/** What the mock host lends its carrier: the songs and playlists an action may name, and its player, which tells
 * the hooks an app tells after it changed. */
export interface CarryParts {
  songs(): readonly Song[]
  playlists(): readonly MockPlaylist[]
  player: {
    carry(play: boolean, songs: readonly Song[], next: boolean): Promise<void>
    opened(to: Destination): void
    press(): void
  }
}

/** The mock host's way of doing what an app does when a target is used. */
export interface Carrier {
  /** A person used a control that client code hears: a press. */
  press(): void
  /** Carries out what the use gave back; `refresh` renders the target that gave it again. `drawsAfter`: a target
   * its server entry renders, whose use is not a paced change, owed `refresh` once the command it names has run. */
  carry(action: Action, refresh: () => Promise<void>, drawsAfter?: boolean): Promise<void>
  /** Runs a command as the test asked (`host.run`, `host.upload`): once it ends, answered or failed, the target whose
   * use handed back what names it renders again, unless it answered a navigate. */
  ran(command: string, run: () => Promise<CommandOutcome | void>): Promise<CommandOutcome | undefined>
}

/** The actions that name a command for the test to run. */
const NAMES_A_COMMAND: ReadonlySet<Action['type']> = new Set(['invoke', 'pick', 'input', 'upload'])

/** The songs `what` names, in order, of those the mock knows; an id it does not know is left out, as an app leaves
 * out one the library does not serve. */
function songsNamed(what: Playable, parts: CarryParts): Song[] {
  const byId = new Map<string, Song>()
  for (const song of parts.songs()) if (!byId.has(song.id)) byId.set(song.id, song)
  const of = (ids: readonly string[]) => ids.flatMap((id) => byId.get(id) ?? [])
  const all = [...byId.values()]
  if ('songIds' in what) return of(what.songIds.slice(0, MAX_SONGS))
  if ('playlistId' in what) return of(parts.playlists().find((playlist) => playlist.id === what.playlistId)?.songIds ?? []).slice(0, MAX_SONGS)
  if ('albumId' in what) return all.filter((song) => song.albumId === what.albumId).slice(0, MAX_SONGS)
  return all.filter((song) => song.artistId === what.artistId).slice(0, MAX_SONGS)
}

/** The carrier of a mock host made of `parts`. */
export function createCarrier(parts: CarryParts): Carrier {
  // The render each command handed back is owed, by the command's id: the latest use's.
  const owed = new Map<string, () => Promise<void>>()
  const carry = async (action: Action, refresh: () => Promise<void>, drawsAfter = false): Promise<void> => {
    if (action.type === 'confirm') return carry(action.action, refresh, drawsAfter)
    if (action.type === 'refresh') return refresh()
    if (action.type === 'navigate') return parts.player.opened(action.to)
    if (drawsAfter && NAMES_A_COMMAND.has(action.type) && 'command' in action) owed.set(action.command, refresh)
    if (action.type !== 'play' && action.type !== 'queue') return
    // None named: the app says there is nothing to play, and changes nothing.
    const songs = songsNamed(action.what, parts)
    if (songs.length === 0) return
    const next = action.type === 'queue' && action.next === true
    await parts.player.carry(action.type === 'play', songs, next)
  }
  const ran = async (command: string, run: () => Promise<CommandOutcome | void>): Promise<CommandOutcome | undefined> => {
    const redraw = owed.get(command)
    owed.delete(command)
    let outcome: CommandOutcome | undefined
    try {
      outcome = (await run()) ?? undefined
      return outcome
    } finally {
      if (redraw && outcome?.action?.type !== 'navigate') await redraw()
    }
  }
  return { press: () => parts.player.press(), carry, ran }
}

const carriers = new WeakMap<object, Carrier>()

/** Holds `carrier` as the one of the mock host whose bridge is `bridge`. */
export function carriesFor(bridge: object, carrier: Carrier): void {
  carriers.set(bridge, carrier)
}

/** The carrier of the mock host in place now; none when no host is. */
export function carrier(): Carrier | undefined {
  const bridge = (globalThis as { [HOST_KEY]?: object })[HOST_KEY]
  return bridge === undefined ? undefined : carriers.get(bridge)
}
