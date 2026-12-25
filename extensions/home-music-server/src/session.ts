// The one way to Jellyfin: signed in as the server's account, its token kept
// sealed and sent in a header, asked for again once when Jellyfin refuses it.
// Nothing thrown or logged from here says where Jellyfin is: a member may read
// what a command answers, and a home's address is no member's to know.
//
// Jellyfin ends a device's earlier token when the same user signs in on the
// same device again. So each Songstress has a device id of its own, and a
// refused token is first compared with the one kept: another run of this
// code may have signed in since.

import { fetchResponse, HttpStatusError, ProviderFailure, queryString, songstress, type NetRequest, type NetResponse } from 'songstress/server'
import { readAccount, type Account } from './account'

/** Signed in: what a request needs. */
export interface Session {
  base: string
  token: string
  /** Whose library is read. */
  userId: string
}

/** What is kept, sealed, between runs. */
interface Kept {
  device: string
  /** The digest of the account the token is for: another account needs another token. */
  account?: string
  token?: string
  userId?: string
}

interface JellyfinUser {
  Id?: string
  Name?: string
  Policy?: { IsDisabled?: boolean }
}

const KEPT = 'session'
/** Long enough for a sleeping disk, short enough that a server that is off never holds a search up. */
const TIMEOUT_MS = 8000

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

/** The user an API key reads as: a key is nobody's, and Jellyfin opens an album or a playlist for a user alone. Always
 * the one the settings name, never one picked for the admin: what that user sees, everyone here does. */
async function userOfKey(account: Account): Promise<string> {
  const users = await json<JellyfinUser[]>(`${account.base}/Users`, { headers: { authorization: authorization(account.apiKey) } }).catch((error: unknown) => {
    throw refusedWith(error, 401, 403) ? new ProviderFailure('sign-in-required', { message: 'Jellyfin refused the API key' }) : error
  })
  const wanted = account.username.toLowerCase()
  const user = users.find((one) => one.Id && one.Name?.toLowerCase() === wanted && !one.Policy?.IsDisabled)
  if (!user) throw new ProviderFailure('not-configured', { message: 'Jellyfin has no such user, or the account is disabled' })
  return user.Id!
}

/** Refuses a public address without `https`: Songstress fetches no song from one, and the password would cross the
 * internet in the clear. A server at home (`network.local`) may answer over plain `http`. */
export async function heldToHttps(base: string): Promise<void> {
  if (!base.startsWith('http:')) return
  const allowed = await songstress.host.permissions()
  if (allowed.network !== 'granted' || allowed['network.local'] === 'granted') return
  throw new ProviderFailure('not-configured', { message: "Songs come from a public address over https alone: set Jellyfin's https address, or the one it has on your own network" })
}

async function signIn(account: Account, device: string): Promise<Session> {
  await heldToHttps(account.base)
  if (account.apiKey) return { base: account.base, token: account.apiKey, userId: await userOfKey(account) }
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

/** The session kept for this account, unless Jellyfin refused its token; else a new sign-in, kept. */
async function open(account: Account, refused: string | undefined): Promise<Session> {
  const kept = await readKept()
  const digest = await songstress.net.sha256(JSON.stringify(account))
  if (kept.account === digest && kept.token && kept.userId && kept.token !== refused) {
    return { base: account.base, token: kept.token, userId: kept.userId }
  }
  const session = await signIn(account, kept.device)
  await songstress.secrets.set(KEPT, JSON.stringify({ device: kept.device, account: digest, token: session.token, userId: session.userId } satisfies Kept))
  return session
}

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
  held = { account: key, session }
  return session
}

type Params = Record<string, string | number | boolean | undefined>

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
    if (error instanceof HttpStatusError && !refusedWith(error, 400, 404)) throw new ProviderFailure('unavailable', { message: `Jellyfin answered ${error.status}` })
    throw error
  }
}

/** The same, read as JSON. */
export const ask = async <T>(path: string, params?: Params): Promise<T> => parsed<T>(await askText(path, params))
