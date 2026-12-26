// The one way to Jellyfin: signed in as the server's account, its token kept
// sealed and sent in a header, asked for again once when Jellyfin refuses it.
// Nothing thrown or logged from here says where Jellyfin is: a member may read
// what a command answers, and a home's address is no member's to know.
//
// Jellyfin ends a device's earlier token when the same user signs in on the
// same device again. So each Songstress has a device id of its own, and a
// refused token is first compared with the one kept: another run of this
// code may have signed in since.
//
// An API key is nobody's, and Jellyfin goes on answering it for a user it
// has disabled or removed since. So its word on that user holds an hour.

import { fetchResponse, HttpStatusError, ProviderFailure, queryString, songstress, type NetRequest, type NetResponse } from 'songstress/server'
import { isPublicIpv4, readAccount, type Account } from './account'

/** Signed in: what a request needs. */
export interface Session {
  base: string
  token: string
  /** Whose library is read. */
  userId: string
  /** With an API key, when Jellyfin last said the user may sign in: milliseconds since 1970. */
  seenAt?: number
}

/** What is kept, sealed, between runs. */
interface Kept {
  device: string
  /** The digest of the account the token is for: another account needs another token. */
  account?: string
  token?: string
  userId?: string
  seenAt?: number
}

interface JellyfinUser {
  Id?: string
  Name?: string
  Policy?: { IsDisabled?: boolean }
}

const KEPT = 'session'
/** Long enough for a sleeping disk, short enough that a server that is off never holds a search up. */
const TIMEOUT_MS = 8000
/** How long Jellyfin's word on an API key's user holds. */
const WORD_HOLDS_MS = 60 * 60_000

/** The header Jellyfin reads a token from; it knows the device the token was given to. */
export const authorization = (token: string) => `MediaBrowser Token="${encodeURIComponent(token)}"`

/** The same header before there is a token: who signs in, and on which device. */
const introduction = (device: string) => `MediaBrowser Client="Songstress", Device="Songstress", DeviceId="${device}", Version="1.0.0"`

/** Where the admin lets this extension at Jellyfin, in the words of the permissions themselves. */
const NOT_ALLOWED =
  "Songstress may not reach Jellyfin yet: allow this extension to reach devices on your own network, or to connect to servers you name when Jellyfin's address is public, and name that address there"

/** Why there is no answer, as anyone may read it. The words are ours whatever the error's were: those of the host and of
 * the SDK name the server asked. */
function unanswered(error: unknown): ProviderFailure {
  const { code, message } = error as { code?: unknown; message?: unknown }
  if (code === 'permission-denied') return new ProviderFailure('not-configured', { message: NOT_ALLOWED })
  if (error instanceof ProviderFailure && error.code === 'rate-limited') {
    return new ProviderFailure('rate-limited', { message: 'Jellyfin asks to slow down', retryAfterS: error.retryAfterS })
  }
  const status = /answered \d{3}$/.exec(String(message))?.[0]
  return new ProviderFailure('unavailable', { message: `Jellyfin ${status ?? (code === 'limit-exceeded' ? 'did not answer in time' : 'did not answer')}` })
}

/** An answer of Jellyfin's, or why there is none in words the admin can act on. */
export async function reach(url: string, init: NetRequest = {}): Promise<NetResponse> {
  return fetchResponse(url, { timeoutMs: TIMEOUT_MS, ...init }).catch((error: unknown) => {
    throw unanswered(error)
  })
}

/** What a status error of ours names in place of the address asked. */
const NAMED = 'http://jellyfin'

/** The body of a 2xx; `HttpStatusError` for any other status. */
async function bodyAt(url: string, init: NetRequest): Promise<string> {
  const response = await reach(url, init)
  if (response.status < 200 || response.status >= 300) throw new HttpStatusError(response.status, NAMED)
  return response.body
}

function parsed<T>(body: string): T {
  try {
    return JSON.parse(body) as T
  } catch {
    throw new ProviderFailure('unavailable', { message: 'Jellyfin answered something that is not JSON' })
  }
}

const json = async <T>(url: string, init: NetRequest): Promise<T> => parsed<T>(await bodyAt(url, init))

const refusedWith = (error: unknown, ...statuses: number[]) => error instanceof HttpStatusError && statuses.includes(error.status)

/** A status that says nothing about what was asked. */
const odd = ({ status }: HttpStatusError) => new ProviderFailure('unavailable', { message: `Jellyfin answered ${status}` })

/** The user an API key reads as: a key is nobody's, and Jellyfin opens an album or a playlist for a user alone. Always
 * the one the settings name, never one picked for the admin: what that user sees, everyone here does. */
async function userOfKey(account: Account): Promise<string> {
  const users = await json<JellyfinUser[]>(`${account.base}/Users`, { headers: { authorization: authorization(account.apiKey) } }).catch((error: unknown) => {
    if (refusedWith(error, 401, 403)) throw new ProviderFailure('sign-in-required', { message: 'Jellyfin refused the API key' })
    throw error instanceof HttpStatusError ? odd(error) : error
  })
  const wanted = account.username.toLowerCase()
  const user = users.find((one) => one.Id && one.Name?.toLowerCase() === wanted && !one.Policy?.IsDisabled)
  if (!user) throw new ProviderFailure('not-configured', { message: 'Jellyfin has no such user, or the account is disabled' })
  return user.Id!
}

/** Refuses plain `http` where it would lead over the internet: to a public IPv4 address written out, whatever is
 * allowed; to any other address while the extension may reach public servers alone (`network` without `network.local`).
 * Songstress fetches no song that way, and the password would cross the internet in the clear. Once devices at home are
 * allowed a name is let be, however public it looks: it may lead to one of them. */
export async function heldToHttps(base: string): Promise<void> {
  if (!base.startsWith('http:')) return
  if (!isPublicIpv4(base)) {
    const allowed = await songstress.host.permissions()
    if (allowed.network !== 'granted' || allowed['network.local'] === 'granted') return
  }
  throw new ProviderFailure('not-configured', { message: "Songs come from a public address over https alone: set Jellyfin's https address, or the one it has on your own network" })
}

async function signIn(account: Account, device: string): Promise<Session> {
  if (account.apiKey) return { base: account.base, token: account.apiKey, userId: await userOfKey(account), seenAt: Date.now() }
  const answer = await json<{ AccessToken?: string; User?: JellyfinUser }>(`${account.base}/Users/AuthenticateByName`, {
    method: 'POST',
    headers: { authorization: introduction(device), 'content-type': 'application/json' },
    body: JSON.stringify({ Username: account.username, Pw: account.password }),
  }).catch((error: unknown) => {
    if (refusedWith(error, 401)) throw new ProviderFailure('sign-in-required', { message: 'Jellyfin refused the user name or the password' })
    if (refusedWith(error, 403)) throw new ProviderFailure('sign-in-required', { message: 'Jellyfin does not let this user in: the account is disabled or locked' })
    throw error
  })
  if (!answer.AccessToken || !answer.User?.Id) throw new ProviderFailure('unavailable', { message: 'Jellyfin signed in without a token' })
  return { base: account.base, token: answer.AccessToken, userId: answer.User.Id }
}

async function readKept(): Promise<Kept> {
  const raw = await songstress.secrets.get(KEPT)
  if (raw) return JSON.parse(raw) as Kept
  return { device: (await songstress.net.sha256(`${Date.now()} ${Math.random()} ${Math.random()}`)).slice(0, 32) }
}

const keep = (kept: Kept) => songstress.secrets.set(KEPT, JSON.stringify(kept))

/** Whether Jellyfin is to say again that an API key's user may sign in. A clock set back is time gone by as well. */
const due = ({ seenAt }: Session) => seenAt !== undefined && Math.abs(Date.now() - seenAt) > WORD_HOLDS_MS

/** The session kept for this account, unless Jellyfin refused its token or is to be asked again; else a new sign-in,
 * kept. Either is held to `https` first, as what the admin allows may have changed since a session was kept. Refused
 * there, it stays kept: nothing was said about the user. */
async function open(account: Account, refused: string | undefined): Promise<Session> {
  await heldToHttps(account.base)
  const kept = await readKept()
  const digest = await songstress.net.sha256(JSON.stringify(account))
  const { device, token, userId, seenAt } = kept
  const last = kept.account === digest && token && userId && token !== refused ? { base: account.base, token, userId, seenAt } : null
  if (last && !due(last)) return last
  let session: Session
  try {
    session = await signIn(account, device)
  } catch (error) {
    if (!last) throw error
    // No answer is no word on the user: the last one stands, and the next call asks again.
    if (error instanceof ProviderFailure && (error.code === 'unavailable' || error.code === 'rate-limited')) return last
    await keep({ device })
    throw error
  }
  await keep({ device, account: digest, token: session.token, userId: session.userId, seenAt: session.seenAt })
  return session
}

/** A password's session, whose token Jellyfin itself ends. An API key's is read where it is kept, each time: Songstress
 * may run two copies of this code at once, and what one learns of the key's user the other is to know as well. */
let held: { account: string; session: Session } | null = null
let opening: { account: string; session: Promise<Session> } | null = null

/** The session of the account the settings hold now. `refused` is a token Jellyfin no longer takes. Calls made while
 * one signs in share it: a sign-in of its own each would end the others'. */
export async function openSession(refused?: string): Promise<Session> {
  const account = await readAccount()
  const key = JSON.stringify(account)
  if (held?.account === key && held.session.token !== refused) return held.session
  if (opening?.account !== key) {
    const mine = { account: key, session: open(account, refused) }
    opening = mine
    const done = () => {
      if (opening === mine) opening = null
    }
    mine.session.then(done, done)
  }
  const session = await opening!.session
  if (!account.apiKey) held = { account: key, session }
  return session
}

type Params = Record<string, string | number | boolean | undefined>

/** Has the next call ask Jellyfin who an API key's user is, however lately it said: "Test the connection" is to find now
 * what the hour would. A password's session is left as it is. */
export async function lookAgain(): Promise<void> {
  const kept = await readKept()
  if (kept.seenAt !== undefined) await keep({ ...kept, seenAt: 0 })
}

/** What Jellyfin answers at a path, signed in. A token it refuses is renewed once. "No such thing" (`HttpStatusError`
 * 400 or 404: an id that is none, or not this user's) is the caller's to read; the rest is a `ProviderFailure`. */
export async function askText(path: string, params: Params = {}): Promise<string> {
  const load = (session: Session) =>
    bodyAt(`${session.base}${path}?${queryString({ userId: session.userId, ...params })}`, { headers: { authorization: authorization(session.token) } })
  const session = await openSession()
  try {
    return await load(session).catch(async (error: unknown) => {
      if (!refusedWith(error, 401)) throw error
      return load(await openSession(session.token))
    })
  } catch (error) {
    if (refusedWith(error, 401)) throw new ProviderFailure('sign-in-required', { message: 'Jellyfin refused the sign-in' })
    if (error instanceof HttpStatusError && !refusedWith(error, 400, 404)) throw odd(error)
    throw error
  }
}

/** The same, read as JSON. */
export const ask = async <T>(path: string, params?: Params): Promise<T> => parsed<T>(await askText(path, params))
