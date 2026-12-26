// What an extension can find out about where it runs, so that it need not
// assume. An app may be unable to run client code or to show free-form views
// (a phone build made for an app store leaves both out): code asks, and
// offers a declared page where a view cannot be shown.

import type { PermissionName } from '../manifest/schema'
import type { Platform, Side } from '../manifest/types.generated'
import type { ForUser } from './data'

/** What an app can show or run of an extension. */
export interface ClientCapabilities {
  /** It runs extensions' client entries. */
  clientCode: boolean
  /** It opens free-form views: in the browser, apart from the app. */
  views: boolean
  /** It draws a `canvas` node of client code's: the web, the Windows desktop,
   * the macOS desktop from 13.3 and the Linux desktop with WebKitGTK 2.46 or
   * later. Left out by an app older than API 0.1.12. */
  canvas?: boolean
  /** It draws the extension's overlays: the web and the desktop. False on
   * every phone, by design: a `ui.overlays` call shows nothing there, and
   * does not fail for it. Left out by an app older than API 0.1.13. */
  overlays?: boolean
  /** It draws the extension's in-app views (`views[].inApp`) inside the app
   * (the web in Chromium browsers on a computer, and the Windows desktop);
   * elsewhere they open in the browser.
   * Left out by an app older than API 0.1.13. */
  inAppViews?: boolean
  /** It draws a page, a panel, a status item or an overlay the server entry
   * renders again once a command run from it ends (the web, the desktop and
   * the phones; SPEC.md section 10, Actions). Left out by an app older than
   * API 0.1.17, which draws one again only on a `refresh`: there, a command
   * that changes what its target shows asks for it with `ui.refresh`.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('mark-heard', async (_input, context) => {
   *   // … what the command changes, which its page shows …
   *   // An app older than API 0.1.17 draws the page again only when asked:
   *   if (!context.client?.capabilities.redraws) await songstress.ui.refresh({ page: 'heard' }, { userId: context.userId })
   * })
   * ```
   */
  redraws?: boolean
}

/** An app that draws an extension's interface or runs its client code. */
export interface ClientInfo {
  /** The app: web, desktop, ios or android. */
  platform: Platform
  /** The version of the component vocabulary the app draws. A node it does
   * not know is shown as "needs a newer app". */
  ui: number
  /** What the app can do: run extensions' client code, open views. */
  capabilities: ClientCapabilities
}

/** Where the code is running. */
export interface HostInfo {
  /** The extension API version of this host: the version `engines.songstress`
   * is held against. */
  apiVersion: string
  /** The entry the code is running as. */
  side: Side
  /** The extension itself, as installed. */
  extension: { id: string; version: string }
  /** The app the code runs in. On the client side only. */
  client?: ClientInfo
}

/** Where one of the extension's permissions stands. `granted`: a call that
 * needs it goes through. `ask-member`: the admin allowed it, and it is one
 * each member grants for themselves (`listening.read`, `listening.history`,
 * `listening.playlists`, `library.write`, `library.acquire` and, from API
 * 0.1.18, `player.control`), which this member has not, or whose yes waits for
 * another since the extension can send what it learns off the server (SPEC.md,
 * section 8), or, asked with no member, which rests with each member.
 * `ask-admin`: the admin has not granted it. */
export type PermissionState = 'granted' | 'ask-member' | 'ask-admin'

/** Each permission the manifest asks for, by name, and where it stands. A
 * permission the manifest does not ask for is not in it. */
export type HostPermissions = { [Name in PermissionName]?: PermissionState }

/** Asking the host about itself. Both sides; no permission. */
export interface Host {
  /** What the code runs in: the API version, the side, the extension, and on the client the app.
   * @example
   * ```ts
   * import { songstress } from 'songstress'
   *
   * const info = await songstress.host.info()
   * console.log(`${info.extension.id} ${info.extension.version}, API ${info.apiVersion}, the ${info.side} side`)
   * ```
   */
  info(): Promise<HostInfo>
  /** Where each permission the manifest asks for stands, so that code tells
   * "not allowed" from "not done yet" without calling what it needs and
   * failing (API 0.1.17): the admin's grants, and in an app the member's own
   * yeses. It tells only the extension's own; it needs no permission. Server
   * code with no member named is told the admin's grants, each permission a
   * member grants that the admin allowed as `ask-member`. A host older than API
   * 0.1.17 answers `not-available`.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const permissions = await songstress.host.permissions()
   * if (permissions['listening.read'] === 'ask-member') {
   *   await songstress.ui.notify({
   *     title: 'Your plays are not shared with this extension',
   *     buttons: [{ title: 'Open Privacy', action: { type: 'navigate', to: { extension: 'privacy' } } }],
   *   })
   * }
   * ```
   */
  permissions(): Promise<HostPermissions>
}

/** The server entry's `host`: where a permission stands for one member. */
export interface ServerHost extends Host {
  /** Where each permission the manifest asks for stands (API 0.1.17): the
   * admin's grants, and with `{ userId }` that member's own yeses too. With
   * no member, a permission each member grants that the admin allowed is
   * `ask-member`: it rests with each of them.
   * @param user - With `{ userId }`, that member's yeses.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('tidy', async (_input, context) => {
   *   const permissions = await songstress.host.permissions({ userId: context.userId })
   *   if (permissions['library.write'] !== 'granted') return { value: 'Allow "change your library" in Settings first.' }
   *   return { value: 'Tidied.' }
   * })
   * ```
   */
  permissions(user?: ForUser): Promise<HostPermissions>
}
