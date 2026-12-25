// Commands: the named actions an extension declares in its manifest and
// carries out in code. Menus, buttons, forms and pages run them by id.

import type { MenuLocation } from '../manifest/schema'
import type { Awaitable, Disposable } from './common'
import type { StoredFile } from './data'
import type { ClientInfo } from './host'
import type { Action, FormValues } from './ui'

/** What a command's handler is told beside its input. */
export interface CommandContext {
  /** The member who ran it. */
  userId: string
  /** How it was run: from a menu, by an action of a page, by a form, by a
   * button of the settings page, by a pick, an input or an upload action with
   * the person's answer, or by client code (`commands.execute`). */
  source: 'menu' | 'action' | 'form' | 'settings' | 'pick' | 'input' | 'upload' | 'code'
  /** The menu it was picked from, when it was. */
  location?: MenuLocation
  /** What that menu was opened on, when it was a song, an album, an artist
   * or a playlist: what `input` is, or names by its `id`. By it a command
   * placed in several menus, or in a search result's, knows what it was
   * handed (API 0.1.18: an older app or server leaves it out).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register<{ id: string } | null>('copy-link', (thing, { kind }) => {
   *   if (thing) return { action: { type: 'copy', text: `https://example.com/${kind}/${thing.id}` } }
   * })
   * ```
   */
  kind?: 'song' | 'album' | 'artist' | 'playlist'
  /** The app it was run from, when a person ran it. */
  client?: ClientInfo
  /** The form's fields, when a form ran it. */
  values?: FormValues
  /** The person's answer, when a pick, an input or an upload action ran it:
   * the id chosen (the ids, for a pick of several), the text written, or the
   * names the files were kept under. */
  answer?: string | string[]
  /** The files kept, when an upload action ran it, in the person's part of
   * the extension's files. */
  files?: StoredFile[]
}

/** What a command leaves behind. Both parts are optional. */
export interface CommandOutcome {
  /** What the app does next, when a person ran the command. */
  action?: Action
  /** What `commands.execute` resolves to, when code ran it. JSON. */
  value?: unknown
}

/** A command's handler. `input` is what the command was run on: the song,
 * album, artist or playlist whose menu it was picked from (whole to an
 * extension granted `library.read`, a playlist only when it may be read as
 * `PanelContext.playlist` says; its `{ id }` alone otherwise; null for a
 * song, an album or an artist the library no longer holds), or the `input`
 * of the action, the form or the call that ran it; null when there is none. */
export type CommandHandler<Input = unknown> = (
  input: Input,
  context: CommandContext,
) => Awaitable<CommandOutcome | void>

/** Commands: the named actions of the manifest's `contributes.commands`.
 * Both sides; no permission. */
export interface Commands {
  /** Sets the handler of one of the manifest's commands, in the entry the
   * command names in `run`.
   * @param id - The id the manifest declares it under.
   * @param handler - What runs the command.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register<{ day: string }>('plays-on', async (input, context) => {
   *   const plays = (await songstress.storage.get<number>(`day:${input.day}`, { userId: context.userId })) ?? 0
   *   return { value: plays, action: { type: 'toast', message: `${plays} songs that day` } }
   * })
   * ```
   */
  register<Input = unknown>(id: string, handler: CommandHandler<Input>): Disposable
}

/** Commands as client code has them: it may also run one. */
export interface ClientCommands extends Commands {
  /** Runs one of the extension's own commands, in the entry it names in
   * `run`, for the member signed in here, and resolves to the `value` it
   * left, undefined when it left none. This is how client code asks its
   * server half for something.
   * Server code has no `execute`: it calls its own functions, and a command
   * it ran would have no member to run for.
   * @param id - The id of one of the extension's commands.
   * @param input - JSON handed to the command's handler as its input.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * // The server entry's "plays-on" command leaves a number as its value.
   * const plays = await songstress.commands.execute<number>('plays-on', { day: '2026-12-24' })
   * await songstress.ui.notify({ title: `${plays ?? 0} songs that day` })
   * ```
   */
  execute<Value = unknown>(id: string, input?: unknown): Promise<Value | undefined>
}
