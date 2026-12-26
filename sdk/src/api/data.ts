// What an extension keeps and reaches: its settings, its own store, its own
// credentials, the network. Every call crosses to the host and so answers
// with a promise; every value that crosses is JSON.
//
// On the server one extension serves every member, so a call that concerns
// one member names them (`{ userId }`). In an app the member is the one
// signed in, and is never named.

import type { Awaitable, Disposable, JsonValue } from './common'
import type { SurfaceAudience } from './ui'

/** What a setting holds. A select holds the `value` of its option, a secret
 * holds text. */
export type SettingValue = string | number | boolean

/** One member, for a call that concerns them. */
export interface ForUser {
  /** The member the call concerns. */
  userId: string
}

/** What `settings.onChange` is told: a setting changed. */
export interface SettingChange {
  /** The setting's key. */
  key: string
  /** What `get` answers at that moment: the value saved, or, cleared, the
   * setting's default, else undefined. A secret's value is told to the
   * server entry, which reads it, and never handed to code in an app. */
  value: SettingValue | undefined
  /** The member whose own setting it is (scope "user"), as the server entry
   * is told it; code in an app hears only its member's own, with no id. */
  userId?: string
}

/** The extension's settings (the manifest's `contributes.settings`), as code
 * in an app reads them: the server's, this member's and this device's.
 * No permission. */
export interface Settings {
  /** What the setting holds: what was set, else its default, else undefined.
   * What was set counts while the setting still takes it (API 0.1.18): a
   * choice whose option an update dropped reads as the default. A secret is
   * undefined here: it never leaves the server.
   * @param key - The setting's key, as the manifest declares it.
   * @example
   * ```ts
   * import { songstress } from 'songstress'
   *
   * const language = (await songstress.settings.get<string>('language')) ?? 'en'
   * console.log(language)
   * ```
   */
  get<Value extends SettingValue = SettingValue>(key: string): Promise<Value | undefined>
  /** Hears each change to a setting this side can read, for as long as the
   * entry is running, with what `get` answers then (cleared, its default).
   * A change does not start an entry: code that is started later reads the
   * setting when it needs it. In an app, each save of a
   * setting its code reads: the member's own or the server's in Settings,
   * and this device's (never a secret).
   * On the server (API 0.1.17), each save of the server's setting or a
   * member's own (named by `userId`) that changed what `get` answers, a
   * secret's too; told after the save is kept, never before, and as a hook
   * is: once, one at a time with the extension's hooks, nothing of the save
   * waiting for it, and dropped under a flood (64 events of the extension
   * waiting already).
   * @param listener - Called with each change.
   * @example
   * ```ts
   * import { songstress } from 'songstress'
   *
   * songstress.settings.onChange(async (change) => {
   *   // Another account's answers are no use: forget them.
   *   if (change.key !== 'account') return
   *   for (const key of await songstress.storage.keys('cache:')) await songstress.storage.delete(key)
   * })
   * ```
   */
  onChange(listener: (change: SettingChange) => Awaitable<void>): Disposable
}

/** The settings as the server entry reads them: settings of scope "server",
 * secrets included, and with `{ userId }` one member's settings of scope
 * "user". A device's settings stay on the device. */
export interface ServerSettings extends Settings {
  /** What the setting holds: what was set, else its default, else undefined
   * (null on a server before API 0.1.18). What was set counts while the
   * setting still takes it (API 0.1.18). Secrets included.
   * @param key - The setting's key, as the manifest declares it.
   * @param user - With `{ userId }`, that member's setting of scope "user".
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onScrobble(async (song, play) => {
   *   // A setting of scope "user": this member's own choice.
   *   const share = await songstress.settings.get<boolean>('share-plays', { userId: play.userId })
   *   if (share !== false) console.log(`${play.userId} played ${song.title}`)
   * })
   * ```
   */
  get<Value extends SettingValue = SettingValue>(key: string, user?: ForUser): Promise<Value | undefined>
}

/** The extension's own store, as code in an app uses it: the signed-in
 * member's part of it. Small JSON values under text keys: a value takes
 * 256 KiB at most, and what apps write 1,000 keys and 1 MiB in a member's
 * part. Permission `storage`. */
export interface Store {
  /** What was last set under the key; undefined when nothing is, and null
   * for a null that was set. The type is the caller's word for it: nothing
   * checks it.
   * @param key - The key.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const seen = (await songstress.storage.get<string[]>('seen')) ?? []
   * console.log(`${seen.length} songs seen`)
   * ```
   */
  get<Value = unknown>(key: string): Promise<Value | undefined>
  /** What was last set under the key, with the server's order of that write
   * (API 0.1.16): what a write on condition (`set`'s `ifRevision`) names.
   * @param key - The key.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const { value, revision } = await songstress.storage.read<number>('count')
   * await songstress.storage.set('count', (value ?? 0) + 1, { ifRevision: revision })
   * ```
   */
  read<Value = unknown>(key: string): Promise<StoredValue<Value>>
  /** Merges a JSON Merge Patch (RFC 7396) into what is kept under the key, on
   * the server, and answers the merged value with its revision (API 0.1.16):
   * a field of the patch replaces that field (an object merges field by
   * field), and a field set to null is removed; a patch that is no object
   * replaces the value. Two writers of different fields both land, and the
   * same patch sent twice gives the same value. What a stored store sends.
   * @param key - The key.
   * @param patch - The fields to change.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const { value } = await songstress.storage.patch<{ pet: string }>('prefs', { pet: 'reyna', size: null })
   * console.log(value?.pet)
   * ```
   */
  patch<Value = unknown>(key: string, patch: JsonValue): Promise<StoredValue<Value>>
  /** Keeps a JSON value under the key, in place of what was there. With
   * `ifRevision` (API 0.1.16), only while the key is still at that revision
   * (0: nothing kept): refused, it answers `written: false` with the revision
   * and the value the key is at, to make the change again on top of. A host
   * of 0.1.16 answers what the write came to; an older one, nothing.
   * @param key - The key.
   * @param value - A JSON value.
   * @param options - `ifRevision`: the revision the value was based on.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onPlay(async (song) => {
   *   const seen = (await songstress.storage.get<string[]>('seen')) ?? []
   *   if (!seen.includes(song.id)) await songstress.storage.set('seen', [...seen, song.id])
   * })
   * ```
   */
  set(key: string, value: unknown, options?: StoreSetOptions): Promise<StoreWrite | undefined>
  /** Forgets a key.
   * @param key - The key.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.storage.delete('seen')
   * ```
   */
  delete(key: string): Promise<void>
  /** The keys held, in order; those that start with `prefix` when given.
   * @param prefix - Only the keys that start with it.
   * @example
   * ```ts
   * import { songstress } from 'songstress'
   *
   * for (const key of await songstress.storage.keys('cache:')) await songstress.storage.delete(key)
   * ```
   */
  keys(prefix?: string): Promise<string[]>
}

/** The store as the client entry uses it: the signed-in member's part, and
 * their part of the extension's files. */
export interface ClientStore extends Store {
  /** The extension's files (`storage.files`): the signed-in member's part. */
  files: Files
  /** Hears that the member's part of the store may have changed elsewhere: the
   * extension's server code (`storage.set(key, value, { userId })`), another of
   * the member's apps, or another surface of this one. `key` names the key, and
   * `revision` the server's order of that write; a change with no key means any
   * may have changed (the app reconnected): read again what you show. The hosts
   * of API 0.1.16 and later tell it; an older one tells nothing. `useStored` and
   * a `createStoredStore` listen for you.
   * @param listener - Told each change.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.storage.onChange(async (change) => {
   *   if (change.key === undefined || change.key === 'prefs') console.log(await songstress.storage.get('prefs'))
   * })
   * ```
   */
  onChange(listener: (change: StorageChange) => Awaitable<void>): Disposable
}

/** A value as it is kept, with the server's order of the write that kept it
 * (API 0.1.16). */
export interface StoredValue<Value = unknown> {
  /** What is kept; undefined when nothing is. */
  value?: Value
  /** The server's order of the write that kept it: 0 when nothing is kept, or
   * for a value kept before 0.1.16. */
  revision: number
  /** False while changes made on this device wait for the server (API
   * 0.1.18): the app answered from its copy on the device, the server's value
   * at `revision` with those changes on top, and sends them when it can
   * reach the server. Absent: nothing of this device waits. */
  confirmed?: false
}

/** A write's condition (API 0.1.16). */
export interface StoreSetOptions {
  /** The revision the value was based on (a `read`'s, or a write's): the write
   * is kept only while the key is still at it. */
  ifRevision?: number
}

/** What a write came to (API 0.1.16): kept under `revision`, or refused
 * because the key moved past the `ifRevision` it was made on, with the
 * revision and the value it is at. */
export interface StoreWrite<Value = unknown> {
  /** Whether it was kept. */
  written: boolean
  /** The revision it was kept under, or (refused) the one the key is at. */
  revision: number
  /** Refused: what the key holds now (none when nothing is). Kept on the
   * device (`confirmed: false`): what now shows there. */
  value?: Value
  /** False when the app kept the write on the device, to send it when it can
   * reach the server (API 0.1.18): `revision` is then the server's last.
   * Absent: the server answered. */
  confirmed?: false
}

/** What `storage.onChange` is told: a key of the member's part changed, or
 * (no key) any may have. */
export interface StorageChange {
  /** The key that changed; none when any may have (the app reconnected). */
  key?: string
  /** The server's order of that write: a later write has a greater one. */
  revision?: number
}

/** What a stored file is, by the ending of its name: `.png`, `.jpg`,
 * `.jpeg` and `.webp` are images, `.json` is JSON, and `.txt`, `.csv`,
 * `.m3u`, `.m3u8`, `.lrc` and `.xspf` are text. A file is what its name says
 * or it is refused: an image's first bytes are that image (never SVG, at
 * most 4096 pixels a side), JSON parses, text is UTF-8. */
export type StoredType = 'image/png' | 'image/jpeg' | 'image/webp' | 'application/json' | 'text/plain'

/** A file of the extension's store. */
export interface StoredFile {
  /** Its name: 1 to 128 of a-z, 0-9, `.`, `_`, `-` and `/`, in up to three
   * folders, ending in one of the endings `StoredType` names. */
  name: string
  /** What it is. */
  type: StoredType
  /** Its size, in bytes. */
  size: number
  /** Its SHA-256, in hex. */
  sha256: string
  /** When it was last written, as an ISO 8601 time. */
  updatedAt: string
  /** An image's width, in pixels. */
  width?: number
  /** An image's height, in pixels. */
  height?: number
}

/** A file's bytes as code reads and writes them: the text of JSON and text,
 * an image's bytes in base64. */
export type FileContent = { text: string } | { base64: string }

/** The extension's files, kept by the server beside its store: what a person
 * gave it with an `upload` action, and what its code wrote. An image among
 * them is shown in a tree as `{ file: name }`. Each member's part and the
 * extension's own hold 64 MiB and 200 files each. Permission `storage`. */
export interface Files {
  /** The files held, by name; those whose name starts with `prefix` when given.
   * @param prefix - Only the files whose name starts with it, such as a folder: `pets/`.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const pets = await songstress.storage.files.list('pets/')
   * console.log(pets.map((file) => `${file.name} (${file.size} bytes)`))
   * ```
   */
  list(prefix?: string): Promise<StoredFile[]>
  /** A file and its bytes: the text of JSON and text, an image in base64; at
   * most 1 MiB (a larger one is `limit-exceeded`: show it as an image). Null
   * when there is none of that name.
   * @param name - The file's name.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const file = await songstress.storage.files.read('pets/pet.json')
   * const pet = file && 'text' in file ? (JSON.parse(file.text) as { displayName?: string }) : null
   * console.log(pet?.displayName ?? 'no pet yet')
   * ```
   */
  read(name: string): Promise<(StoredFile & FileContent) | null>
  /** Writes a file, in place of one of the same name: at most 512 KiB from
   * code (a person's own upload may be larger).
   * @param name - The file's name; its ending says what it must be.
   * @param content - Its text, or an image's bytes in base64.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.storage.files.write('notes/today.txt', { text: 'Played the whole album twice.' })
   * ```
   */
  write(name: string, content: FileContent): Promise<StoredFile>
  /** Deletes a file; nothing happens when there is none of that name.
   * @param name - The file's name.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * for (const file of await songstress.storage.files.list('cache/')) await songstress.storage.files.delete(file.name)
   * ```
   */
  delete(name: string): Promise<void>
}

/** The extension's files as the server entry uses them. Each call names its
 * part as a surface's state is named (`SurfaceAudience`): `{ userId }` for
 * one member's, which is the part code in that member's apps sees and their
 * uploads go to; `{ everyone: true }` for the extension's own, whose images
 * every member who sees the install may be shown. A call that names neither,
 * or an empty member, is `invalid`. */
export interface ServerFiles {
  /** The files held, by name; those whose name starts with `prefix` when given.
   * @param prefix - Only the files whose name starts with it; `''` for every file.
   * @param who - `{ userId }` for that member's part, `{ everyone: true }` for the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('uploaded', async (_input, context) => {
   *   const mine = await songstress.storage.files.list('', { userId: context.userId })
   *   console.log(`${mine.length} files`)
   * })
   * ```
   */
  list(prefix: string, who: SurfaceAudience): Promise<StoredFile[]>
  /** A file and its bytes, at most 1 MiB; null when there is none of that name.
   * @param name - The file's name.
   * @param who - `{ userId }` for that member's part, `{ everyone: true }` for the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('restore', async (_input, context) => {
   *   const file = await songstress.storage.files.read('backup.json', { userId: context.userId })
   *   if (file && 'text' in file) console.log(`${(JSON.parse(file.text) as unknown[]).length} playlists to restore`)
   * })
   * ```
   */
  read(name: string, who: SurfaceAudience): Promise<(StoredFile & FileContent) | null>
  /** Writes a file, in place of one of the same name: at most 512 KiB.
   * @param name - The file's name; its ending says what it must be.
   * @param content - Its text, or an image's bytes in base64.
   * @param who - `{ userId }` for that member's part, `{ everyone: true }` for the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member
   * declare const placeholder: string // a PNG's bytes, in base64
   *
   * await songstress.storage.files.write('backup.json', { text: JSON.stringify([]) }, { userId })
   * // The extension's own picture, which every member who has none of that name is shown.
   * await songstress.storage.files.write('pets/default.png', { base64: placeholder }, { everyone: true })
   * ```
   */
  write(name: string, content: FileContent, who: SurfaceAudience): Promise<StoredFile>
  /** Deletes a file; nothing happens when there is none of that name.
   * @param name - The file's name.
   * @param who - `{ userId }` for that member's part, `{ everyone: true }` for the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member
   *
   * await songstress.storage.files.delete('backup.json', { userId })
   * ```
   */
  delete(name: string, who: SurfaceAudience): Promise<void>
}

/** The store as the server entry uses it: one part for the extension as a
 * whole, and with `{ userId }` one part for each member, which is the part
 * code in that member's apps sees. Two sandboxes may run the entry at once,
 * each with its own variables, and they are started and stopped as needed:
 * what must last, or is shared by two calls, goes here, not in a variable.
 * Every part together holds 10,000 keys and 8 MiB, the secrets among them:
 * past either a write is `limit-exceeded`. */
export interface ServerStore extends Store {
  /** What was last set under the key; undefined when nothing is, and null
   * for a null that was set (a server before API 0.1.18 answered null for
   * both: `??` reads either).
   * @param key - The key.
   * @param user - With `{ userId }`, that member's part; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (song, play) => {
   *   const day = play.startedAt.slice(0, 10)
   *   const plays = (await songstress.storage.get<number>(`day:${day}`, { userId: play.userId })) ?? 0
   *   console.log(`${song.title}, after ${plays} songs that day`)
   * })
   * ```
   */
  get<Value = unknown>(key: string, user?: ForUser): Promise<Value | undefined>
  /** What was last set under the key, the extension's or, with `{ userId }`,
   * one member's, with the server's order of that write (API 0.1.16).
   * @param key - The key.
   * @param user - With `{ userId }`, that member's part; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('mood', async (input, context) => {
   *   const user = { userId: context.userId }
   *   const { value, revision } = await songstress.storage.read<Record<string, unknown>>('prefs', user)
   *   await songstress.storage.set('prefs', { ...value, mood: input }, { ...user, ifRevision: revision })
   * })
   * ```
   */
  read<Value = unknown>(key: string, user?: ForUser): Promise<StoredValue<Value>>
  /** Merges a JSON Merge Patch (RFC 7396) into what is kept under the key, the
   * extension's or, with `{ userId }`, one member's, and answers the merged
   * value with its revision (API 0.1.16). A member's change is told to their
   * apps, whose stored stores follow it.
   * @param key - The key.
   * @param patch - The fields to change; a field set to null is removed.
   * @param user - With `{ userId }`, that member's part; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('rest', async (_input, context) => {
   *   await songstress.storage.patch('prefs', { shown: false }, { userId: context.userId })
   * })
   * ```
   */
  patch<Value = unknown>(key: string, patch: JsonValue, user?: ForUser): Promise<StoredValue<Value>>
  /** Keeps a JSON value under the key, in place of what was there; with
   * `ifRevision` beside `userId` (API 0.1.16), only while that member's key is
   * still at that revision (refused: `written: false`, with the revision and
   * the value it is at).
   * @param key - The key.
   * @param value - A JSON value.
   * @param user - With `{ userId }`, that member's part; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (song, play) => {
   *   await songstress.storage.set('last-played', { songId: song.id, at: play.startedAt }, { userId: play.userId })
   * })
   * ```
   */
  set(key: string, value: unknown, user?: ForUser & StoreSetOptions): Promise<StoreWrite | undefined>
  /** Forgets a key, the extension's or, with `{ userId }`, one member's.
   * @param key - The key.
   * @param user - With `{ userId }`, that member's part; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register<{ day: string }>('forget-day', async (input, context) => {
   *   await songstress.storage.delete(`day:${input.day}`, { userId: context.userId })
   * })
   * ```
   */
  delete(key: string, user?: ForUser): Promise<void>
  /** The keys held, in order; those that start with `prefix` when given.
   * @param prefix - Only the keys that start with it.
   * @param user - With `{ userId }`, that member's part; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('forget-every-day', async (_input, context) => {
   *   const member = { userId: context.userId }
   *   for (const key of await songstress.storage.keys('day:', member)) await songstress.storage.delete(key, member)
   * })
   * ```
   */
  keys(prefix?: string, user?: ForUser): Promise<string[]>
  /** The extension's files (`storage.files`): a member's part, or its own. */
  files: ServerFiles
}

/** The extension's own credentials: tokens it was handed, kept sealed, never
 * sent to an app and never shown again. Server entry; permission `secrets`.
 * For a key a person types, declare a setting of type "secret" instead. */
export interface Secrets {
  /** A secret kept under this key, the extension's or, with `{ userId }`, one member's; undefined when there is none
   * (null on a server before API 0.1.18).
   * @param key - The key.
   * @param user - With `{ userId }`, that member's secret; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onScrobble(async (song, play) => {
   *   const token = await songstress.secrets.get('token', { userId: play.userId })
   *   if (!token) return // this member has not signed in
   *   console.log(`scrobbling ${song.title} for ${play.userId}`)
   * })
   * ```
   */
  get(key: string, user?: ForUser): Promise<string | undefined>
  /** Keeps a secret, sealed, under this key.
   * @param key - The key.
   * @param value - The secret.
   * @param user - With `{ userId }`, that member's secret; left out, the extension's own.
   * @example
   * ```ts
   * import { fetchJson, songstress } from 'songstress/server'
   *
   * songstress.commands.register<{ apiKey: string }>('save-key', async (input, context) => {
   *   const me = await fetchJson<{ name: string }>('https://api.example.com/me', { headers: { 'x-api-key': input.apiKey } })
   *   await songstress.secrets.set('api-key', input.apiKey, { userId: context.userId })
   *   return { action: { type: 'toast', message: `Signed in as ${me.name}`, tone: 'success' } }
   * })
   * ```
   */
  set(key: string, value: string, user?: ForUser): Promise<void>
  /** Forgets the secret under this key.
   * @param key - The key.
   * @param user - With `{ userId }`, that member's secret; left out, the extension's own.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('forget-key', async (_input, context) => {
   *   await songstress.secrets.delete('api-key', { userId: context.userId })
   * })
   * ```
   */
  delete(key: string, user?: ForUser): Promise<void>
}

/** A request, as plain data. */
export interface NetRequest {
  /** Left out, "GET". */
  method?: 'GET' | 'HEAD' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Sent as given. Without a `User-Agent` of its own the request says
   * `songstress-extension/<API version>`; one named here replaces it, for a
   * service that asks a client to say who it is. */
  headers?: Record<string, string>
  /** The request's body, written as `bodyEncoding` says. */
  body?: string
  /** How `body` is written: as text (the default) or as base64 for bytes. */
  bodyEncoding?: 'text' | 'base64'
  /** How the answer's body is wanted: text (the default) or base64. */
  responseEncoding?: 'text' | 'base64'
  /** Give up after this long. The host has its own limit, which wins. */
  timeoutMs?: number
  /** Left out, "follow": each hop is held to the hosts granted. "manual"
   * hands back the redirect itself. */
  redirect?: 'follow' | 'manual'
}

/** An answer, as plain data. */
export interface NetResponse {
  /** The HTTP status of the answer: 200, 404. */
  status: number
  /** The address that answered, after redirects. */
  url: string
  /** Header names in lowercase. */
  headers: Record<string, string>
  /** The answer's body, as text or as base64, as the request's `responseEncoding` asked. */
  body: string
}

/** The network. There is no global `fetch`: this is the only way out, and it
 * goes where the manifest's `network` permission names hosts and nowhere
 * else. Server code may also reach the user's own network, the targets of
 * `network.local`; client code never does: from an app, a request goes to
 * the public hosts `network` names alone, which the server's host holds it
 * to. The address a name resolves to is checked when connecting and on every
 * redirect, and an answer larger than the host allows is refused. */
export interface Net {
  /** Makes a request to a host the manifest names.
   * @param url - The address, at a host the manifest names.
   * @param request - The method, the headers and the body; a GET with none left out.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * const answer = await songstress.net.fetch('https://api.example.com/v1/charts', {
   *   headers: { accept: 'application/json' },
   *   timeoutMs: 10_000,
   * })
   * if (answer.status === 200) console.log(JSON.parse(answer.body))
   * ```
   */
  fetch(url: string, request?: NetRequest): Promise<NetResponse>
}

/** The network as the server entry has it: requests, and the digests a
 * service asks a request to carry (a webhook's signature, a body's hash),
 * worked out by the server. No permission. */
export interface ServerNet extends Net {
  /** The SHA-256 of text's UTF-8 bytes, as 64 lowercase hex digits. At most
   * 1 MiB of text.
   * @param data - The text.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * const body = JSON.stringify({ event: 'play' })
   * const digest = await songstress.net.sha256(body)
   * await songstress.net.fetch('https://hooks.example.com/in', { method: 'POST', body, headers: { 'x-content-sha256': digest } })
   * ```
   */
  sha256(data: string): Promise<string>
  /** The HMAC-SHA-256 of text's UTF-8 bytes under a key (RFC 2104), as 64
   * lowercase hex digits: how a webhook proves who sent it. The key is text
   * (its UTF-8 bytes), or bytes as `{ hex }` or `{ base64 }`: a secret given
   * in base64, or the last link of a chain of HMACs (as AWS signs). At most
   * 1 MiB of text and 4 KiB of key; an empty key is `invalid`.
   * @param key - The shared secret: text, `{ hex }` or `{ base64 }`.
   * @param data - The text signed: usually the request's body.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * const secret = (await songstress.secrets.get('signing-secret')) ?? ''
   * const body = JSON.stringify({ event: 'favorite', songId: 's1' })
   * const signature = await songstress.net.hmacSha256(secret, body)
   * await songstress.net.fetch('https://hooks.example.com/in', { method: 'POST', body, headers: { 'x-signature-256': `sha256=${signature}` } })
   * // A chain: each link's key is the last link's bytes.
   * const day = await songstress.net.hmacSha256(`AWS4${secret}`, '20261130')
   * const region = await songstress.net.hmacSha256({ hex: day }, 'eu-west-1')
   * console.log(region)
   * ```
   */
  hmacSha256(key: string | { hex: string } | { base64: string }, data: string): Promise<string>
}
