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
// `host.upload`). The command one names is told the app the target is held
// in, as the app that runs it tells it. Handed back by a target its server
// entry renders, it is owed what an app does once that command ends (API
// 0.1.17, testdata/data/redraws.json): when the test has run it, and the
// commands its answers led to (a question's, a yes's, an invoke's), the
// target renders again once, unless one of them opened a page; in an app
// older than 0.1.17 (no `client.capabilities.redraws`), only when one
// answered a `refresh`.

import type { Action, ClientInfo, CommandOutcome, Destination, Playable, Song } from '../api/index'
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

/** What a target used is owed once the commands its use led to have run: nothing (client code draws it, or the use
 * was a paced change: a text field's letters, a slider's moves); a render when one answered a `refresh` (its server
 * entry renders it, in an app older than API 0.1.17); a render once the last of them ended, unless one opened a page
 * (its server entry renders it, in an app that says `redraws`). */
export type Owed = 'nothing' | 'refresh' | 'end'

/** One use of a mounted target, as the app carrying out what it gave back knows it. */
export interface Use {
  /** Renders the target again. */
  refresh: () => Promise<void>
  /** The app the target is held in: a command the use leads to is told it. */
  client: ClientInfo | undefined
  owed: Owed
}

/** The mock host's way of doing what an app does when a target is used. */
export interface Carrier {
  /** A person used a control that client code hears: a press. */
  press(): void
  /** Carries out what the use gave back; a `refresh` renders the target again. A command it names is the use's. */
  carry(action: Action, use: Use): Promise<void>
  /** Runs a command as the test asked (`host.run`, `host.upload`), `run` handed the app of the use that led to it
   * (none led to it: undefined). Once it ends, answered or failed, the use goes on to the command its answer runs
   * (a question's, a yes's, an invoke's), or is done: its target renders again as it is owed. */
  ran(command: string, run: (app: ClientInfo | undefined) => Promise<CommandOutcome | void>): Promise<CommandOutcome | undefined>
}

/** The actions that name a command for the test to run. */
const NAMES_A_COMMAND: ReadonlySet<Action['type']> = new Set(['invoke', 'pick', 'input', 'upload'])

/** An action that names a command for the test to run. */
const namesCommand = (action: Action): action is Extract<Action, { command: string }> => NAMES_A_COMMAND.has(action.type) && 'command' in action

/** What an action comes to once each `confirm` in it is answered yes, as the mock app answers one. */
const yes = (action: Action): Action => (action.type === 'confirm' ? yes(action.action) : action)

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

/** Where a use goes once one of the commands it led to ended with `answer` (none: it failed, or answered nothing): on
 * to the command `answer` runs, or done, its target rendered again as it is owed (`handed`, by command id). */
async function goOn(use: Use, answer: Action | undefined, handed: Map<string, Use>): Promise<void> {
  const next = answer === undefined ? undefined : yes(answer)
  if (next !== undefined && namesCommand(next)) {
    handed.set(next.command, use)
    return
  }
  if (use.owed === 'nothing' || next?.type === 'navigate') return
  if (use.owed === 'end' || next?.type === 'refresh') await use.refresh()
}

/** The carrier of a mock host made of `parts`. */
export function createCarrier(parts: CarryParts): Carrier {
  // The use each handed-back command is part of, by the command's id: the latest use's.
  const handed = new Map<string, Use>()
  const carry = async (action: Action, use: Use): Promise<void> => {
    if (action.type === 'confirm') return carry(action.action, use)
    if (action.type === 'refresh') return use.refresh()
    if (action.type === 'navigate') return parts.player.opened(action.to)
    if (namesCommand(action)) handed.set(action.command, use)
    if (action.type !== 'play' && action.type !== 'queue') return
    // None named: the app says there is nothing to play, and changes nothing.
    const songs = songsNamed(action.what, parts)
    if (songs.length === 0) return
    const next = action.type === 'queue' && action.next === true
    await parts.player.carry(action.type === 'play', songs, next)
  }
  const ran = async (command: string, run: (app: ClientInfo | undefined) => Promise<CommandOutcome | void>): Promise<CommandOutcome | undefined> => {
    const use = handed.get(command)
    handed.delete(command)
    let outcome: CommandOutcome | undefined
    try {
      outcome = (await run(use?.client)) ?? undefined
      return outcome
    } finally {
      if (use) await goOn(use, outcome?.action, handed)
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
