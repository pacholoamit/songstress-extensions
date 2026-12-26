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
// answered a `refresh`. A question (a pick, an input, an upload, or a
// confirm whose yes runs a command) is shown until the test answers it, by
// running its command, or closes it unanswered (`host.dismiss()`), as a
// person does (a confirm answered no): then nothing more runs,
// and the use is done, its target rendered as it is owed if a command of it
// ran (a press's own question closed draws nothing). One is shown at a time:
// a question asked while another is shown puts that one away unanswered, as
// the apps do.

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

/** The use a command is that the test ran by itself, as a person runs one from a menu or by its key: no target led to
 * it, so nothing is drawn after it. A question it answers is shown all the same. */
const BY_ITSELF: Use = { refresh: () => Promise.resolve(), client: undefined, owed: 'nothing' }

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
  /** The person closes the question shown, unanswered (`host.dismiss`): nothing more runs, and the use it is part of
   * is done. */
  dismiss(): Promise<void>
}

/** A question shown to the person: the use it is part of, the command its answer (or a confirm's yes) runs, and
 * whether a command of the use ran before it, so that closing it ends the use. */
interface Shown {
  readonly use: Use
  readonly command: string
  readonly ends: boolean
}

/** The questions whose answer goes to the command they name. */
const ASKS: ReadonlySet<Action['type']> = new Set(['pick', 'input', 'upload'])

/** The actions that name a command for the test to run. */
const NAMES_A_COMMAND: ReadonlySet<Action['type']> = new Set(['invoke', 'pick', 'input', 'upload'])

/** An action that names a command for the test to run. */
const namesCommand = (action: Action): action is Extract<Action, { command: string }> => NAMES_A_COMMAND.has(action.type) && 'command' in action

/** What an action comes to once each `confirm` in it is answered yes, as the mock app answers one. */
const yes = (action: Action): Action => (action.type === 'confirm' ? yes(action.action) : action)

/** Whether `action` asks the person something the test answers by running the command it names, or closes
 * (`dismiss`): a pick, an input, an upload, or a confirm whose yes runs a command. A confirm whose yes runs none, the
 * mock answers yes as it hands it back. */
const asks = (action: Action): boolean => ASKS.has(yes(action).type) || (action.type === 'confirm' && namesCommand(yes(action)))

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

/** A use done: its target rendered again as it is owed, after `last` (what the last command answered, once each
 * confirm in it is answered yes; none when it failed, answered nothing, or its question was closed). */
async function done(use: Use, last: Action | undefined): Promise<void> {
  if (use.owed === 'nothing' || last?.type === 'navigate') return
  if (use.owed === 'end' || last?.type === 'refresh') await use.refresh()
}

/** The carrier of a mock host made of `parts`. */
export function createCarrier(parts: CarryParts): Carrier {
  // The use each handed-back command is part of, by the command's id: the latest use's.
  const handed = new Map<string, Use>()
  let shown: Shown | undefined
  /** The question closed unanswered: its command is no longer the use's, and the use is done if a command of it ran. */
  const closed = async (question: Shown): Promise<void> => {
    if (handed.get(question.command) !== question.use) return
    handed.delete(question.command)
    if (question.ends) await done(question.use, undefined)
  }
  /** `question` is shown now: one shown before is put away unanswered. */
  const ask = async (question: Shown): Promise<void> => {
    const before = shown
    shown = question
    if (before) await closed(before)
  }
  /** Where a use goes once one of the commands it led to ended with `answer` (none: it failed, or answered nothing):
   * on to the command `answer` runs (a question shown until it is answered or closed), or done. */
  const goOn = async (use: Use, answer: Action | undefined): Promise<void> => {
    if (answer === undefined) return done(use, undefined)
    const next = yes(answer)
    if (!namesCommand(next)) return done(use, next)
    if (asks(answer)) await ask({ use, command: next.command, ends: true })
    handed.set(next.command, use)
  }
  const carry = async (action: Action, use: Use): Promise<void> => {
    const next = yes(action)
    if (namesCommand(next)) {
      // A press's own question: nothing of the use has run yet.
      if (asks(action)) await ask({ use, command: next.command, ends: false })
      handed.set(next.command, use)
      return
    }
    if (next.type === 'refresh') return use.refresh()
    if (next.type === 'navigate') return parts.player.opened(next.to)
    if (next.type !== 'play' && next.type !== 'queue') return
    // None named: the app says there is nothing to play, and changes nothing.
    const songs = songsNamed(next.what, parts)
    if (songs.length === 0) return
    await parts.player.carry(next.type === 'play', songs, next.type === 'queue' && next.next === true)
  }
  const ran = async (command: string, run: (app: ClientInfo | undefined) => Promise<CommandOutcome | void>): Promise<CommandOutcome | undefined> => {
    const use = handed.get(command) ?? BY_ITSELF
    handed.delete(command)
    // Its command run: the question shown is answered.
    if (shown?.command === command) shown = undefined
    let outcome: CommandOutcome | undefined
    try {
      outcome = (await run(use.client)) ?? undefined
      return outcome
    } finally {
      await goOn(use, outcome?.action)
    }
  }
  const dismiss = async (): Promise<void> => {
    const question = shown
    if (!question) throw new Error('No question is shown: nothing pressed or run asks the person anything now (a pick, an input, an upload, or a confirm whose yes runs a command, unanswered).')
    shown = undefined
    await closed(question)
  }
  return { press: () => parts.player.press(), carry, ran, dismiss }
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
