// What an extension can find out about where it runs, so that it need not
// assume. An app may be unable to run client code or to show free-form views
// (a phone build made for an app store leaves both out): code asks, and
// offers a declared page where a view cannot be shown.

import type { Platform, Side } from '../manifest/types.generated'

/** What an app can show or run of an extension. */
export interface ClientCapabilities {
  /** It runs extensions' client entries. */
  clientCode: boolean
  /** It opens free-form views: in the browser, apart from the app. */
  views: boolean
  /** It draws a `canvas` node of client code's (the web, and the macOS
   * desktop from 13.3). Left out by an app older than API 0.1.12. */
  canvas?: boolean
  /** It draws the extension's overlays (the web and the desktop). Left out
   * by an app older than API 0.1.13. */
  overlays?: boolean
  /** It draws the extension's in-app views (`views[].inApp`) inside the app
   * (the web and the macOS desktop); elsewhere they open in the browser.
   * Left out by an app older than API 0.1.13. */
  inAppViews?: boolean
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
}
