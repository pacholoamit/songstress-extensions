// What the admin set: where Jellyfin is, and whose account to use.

import { parseUrl, ProviderFailure, songstress } from 'songstress/server'

/** The server's one Jellyfin account, as its settings hold it. */
export interface Account {
  /** Jellyfin's address with no slash at its end, its base path kept (`http://192.168.1.20:8096`). */
  base: string
  /** Whose library is shared, with a password or an API key alike. */
  username: string
  password: string
  /** Instead of the user's password. */
  apiKey: string
}

const LOCAL = /^(?:localhost|127\.\d+\.\d+\.\d+)(?::\d+)?$/

/** A host no public server goes by: a single word, an address written out, or a name with an end home networks use. */
const AT_HOME = /^[^.]+$|^[\d.]+$|\.(?:local|localdomain|lan|home|internal|home\.arpa)$/i

/** How an address typed without its scheme is asked: a public name over `https`, as a browser would ask it; one at
 * home, or one with a port, over `http`, as Jellyfin itself answers. */
function withScheme(text: string): string {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return text
  const host = text.split(/[/?#]/, 1)[0]!
  return `${/:\d+$/.test(host) || AT_HOME.test(host) ? 'http' : 'https'}://${text}`
}

/** The address a person typed or copied from their browser as Jellyfin's base, without the web app's own path; null
 * for what is no address. */
function baseOf(typed: string): string | null {
  const url = parseUrl(withScheme(typed.trim()))
  if (!url || /\s/.test(url.host)) return null
  const path = url.path.replace(/\/web(?:\/.*)?$/i, '').replace(/\/+$/, '')
  return `${url.scheme}://${url.host}${path}`
}

/** Whether the address is the machine that asks: in a container, Songstress's own and never Jellyfin's. */
export function isThisMachine(base: string): boolean {
  return LOCAL.test(parseUrl(base)?.host ?? '')
}

async function setting(key: string): Promise<string> {
  const value = await songstress.settings.get<string>(key)
  return typeof value === 'string' ? value.trim() : ''
}

/** The account the settings hold; `not-configured`, with what is missing, when they hold none. An API key is nobody's:
 * without a user it would open the first administrator's library, private playlists and all, to everyone here. */
export async function readAccount(): Promise<Account> {
  const [address, username, apiKey] = await Promise.all([setting('address'), setting('username'), setting('apiKey')])
  // A password is taken as it was typed: a space may be part of it.
  const password = (await songstress.settings.get<string>('password')) ?? ''
  if (!address) throw new ProviderFailure('not-configured', { message: "Jellyfin's address is not set" })
  const base = baseOf(address)
  if (!base) throw new ProviderFailure('not-configured', { message: "Jellyfin's address is not one: write it as http://192.168.1.20:8096" })
  if (!username) throw new ProviderFailure('not-configured', { message: 'Say whose music to share: set the name of a Jellyfin user' })
  return { base, username, password, apiKey }
}
