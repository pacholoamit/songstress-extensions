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

/** A name no public server goes by: a single word, or one with an end home networks use. */
const HOME_NAME = /^[^.]+$|\.(?:local|localdomain|lan|home|internal|home\.arpa)$/i

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/

/** The IPv4 addresses of home networks and of the machine itself, the ones Songstress takes for them too: 10/8, 127/8,
 * 172.16/12 and 192.168/16. */
const HOME_IPV4 = /^(?:10|127|172\.(?:1[6-9]|2\d|3[01])|192\.168)\./

/** The ports asked over `https` when no scheme is said: the web's own, and the one Jellyfin keeps for it. */
const HTTPS_PORTS = ['443', '8920']

/** How an address typed without its scheme is asked. With a port, over `https` at one of those and over `http` at any
 * other, as Jellyfin itself answers. Without one, over `http` at home and over `https`, as a browser would, elsewhere. */
function withScheme(text: string): string {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return text
  const host = text.split(/[/?#]/, 1)[0]!
  const port = /:(\d+)$/.exec(host)?.[1]
  const atHome = HOME_NAME.test(host) || (IPV4.test(host) && HOME_IPV4.test(host))
  return `${(port ? HTTPS_PORTS.includes(port) : !atHome) ? 'https' : 'http'}://${text}`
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

/** Whether the address is an IPv4 one written out that is no home network's: public for certain, as no name is. */
export function isPublicIpv4(base: string): boolean {
  const host = (parseUrl(base)?.host ?? '').replace(/:\d+$/, '')
  return IPV4.test(host) && !HOME_IPV4.test(host)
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
