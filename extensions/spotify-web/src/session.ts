// The session of Spotify's web player, and what it asks with it. The player
// is anonymous: its page hands out a client version and a device cookie, an
// access token takes a one-time code (totp.ts), a client token is granted for
// the device, and the catalogue answers GraphQL persisted queries.
//
// From the Mornye "spotify-web" extension 1.10.9 (Copyright 2026 zarzet,
// LGPL-3.0-only; see NOTICE). Unofficial: Spotify may change any of it.

import { base64Text, fetchJson, fetchResponse, HttpStatusError, KeptValue, ProviderFailure, type NetRequest } from 'songstress/server'
import { TOTP_VERSION, totp } from './totp'

export const SITE = 'https://open.spotify.com'
const SKEW_MS = 60 * 1000
/** What a desktop browser sends: Spotify's web player is one. */
export const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

interface Session {
  clientVersion: string
  deviceId: string
  cookies: Record<string, string>
  accessToken: string
  accessUntil: number
  clientId: string
  clientToken: string
  clientUntil: number
}

const kept = new KeptValue<Session>('session')

/** The cookies a response sets, from Set-Cookie headers the host joined
 * with commas (an Expires date holds one too). */
function cookiesIn(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of (header ?? '').split(/,\s*(?=[A-Za-z0-9_.-]+=)/)) {
    const match = /^([^=;\s]+)=([^;]*)/.exec(part.trim())
    if (match) out[match[1]!] = match[2]!
  }
  return out
}

const cookieHeader = (cookies: Record<string, string>) =>
  Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ')

function randomDevice(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function startSession(): Promise<Session> {
  const answer = await fetchResponse(SITE, { headers: { 'user-agent': BROWSER } })
  if (answer.status !== 200) throw new ProviderFailure('unavailable', { message: `open.spotify.com answered ${answer.status}` })
  const cookies = cookiesIn(answer.headers['set-cookie'])
  const config = /<script id="appServerConfig" type="text\/plain">([^<]+)<\/script>/.exec(answer.body)?.[1]
  let clientVersion = ''
  try {
    clientVersion = String((JSON.parse(base64Text(config ?? '')) as { clientVersion?: string }).clientVersion ?? '')
  } catch {
    // Left empty: refused below.
  }
  if (!clientVersion) throw new ProviderFailure('unavailable', { message: "Spotify's page named no client version" })
  return {
    clientVersion,
    deviceId: cookies.sp_t || randomDevice(),
    cookies,
    accessToken: '',
    accessUntil: 0,
    clientId: '',
    clientToken: '',
    clientUntil: 0,
  }
}

async function accessToken(s: Session): Promise<void> {
  const code = totp(Date.now())
  const url = `${SITE}/api/token?reason=init&productType=web-player&totp=${code}&totpVer=${TOTP_VERSION}&totpServer=${code}`
  const answer = await fetchResponse(url, { headers: { 'user-agent': BROWSER, cookie: cookieHeader(s.cookies), 'content-type': 'application/json;charset=UTF-8' } })
  if (answer.status !== 200) throw new ProviderFailure('unavailable', { message: `Spotify refused an access token (${answer.status})` })
  Object.assign(s.cookies, cookiesIn(answer.headers['set-cookie']))
  const data = JSON.parse(answer.body) as { accessToken?: string; clientId?: string; accessTokenExpirationTimestampMs?: number }
  if (!data.accessToken || !data.clientId) throw new ProviderFailure('unavailable', { message: "Spotify's access token came incomplete" })
  s.accessToken = data.accessToken
  s.clientId = data.clientId
  s.accessUntil = Number(data.accessTokenExpirationTimestampMs ?? 0) || Date.now() + 30 * 60 * 1000
}

async function clientToken(s: Session): Promise<void> {
  const body = JSON.stringify({
    client_data: {
      client_version: s.clientVersion,
      client_id: s.clientId,
      js_sdk_data: { device_brand: 'unknown', device_model: 'unknown', os: 'windows', os_version: 'NT 10.0', device_id: s.deviceId, device_type: 'computer' },
    },
  })
  const data = await fetchJson<{ response_type?: string; granted_token?: { token?: string; expires_after_seconds?: number } }>(
    'https://clienttoken.spotify.com/v1/clienttoken',
    { method: 'POST', body, headers: { 'user-agent': BROWSER, 'content-type': 'application/json', accept: 'application/json' } },
  )
  if (data.response_type !== 'RESPONSE_GRANTED_TOKEN_RESPONSE' || !data.granted_token?.token) {
    throw new ProviderFailure('unavailable', { message: 'Spotify granted no client token' })
  }
  s.clientToken = data.granted_token.token
  s.clientUntil = Date.now() + Number(data.granted_token.expires_after_seconds ?? 3600) * 1000
}

/** A session whose two tokens are good: kept, or made afresh. */
async function session(): Promise<Session> {
  const held = await kept.get()
  if (held && held.accessUntil - SKEW_MS > Date.now() && held.clientUntil - SKEW_MS > Date.now()) return held
  const s = held ?? (await startSession())
  if (!(s.accessUntil - SKEW_MS > Date.now())) await accessToken(s)
  if (!(s.clientUntil - SKEW_MS > Date.now())) await clientToken(s)
  await kept.set(s, Math.min(s.accessUntil, s.clientUntil))
  return s
}

function playerHeaders(s: Session): Record<string, string> {
  return { 'user-agent': BROWSER, authorization: `Bearer ${s.accessToken}`, 'client-token': s.clientToken, 'spotify-app-version': s.clientVersion }
}

/** A persisted GraphQL query of the web player. A session Spotify refuses
 * is made again, once. */
export async function gql<T>(operationName: string, variables: Record<string, unknown>, sha256Hash: string): Promise<T> {
  const body = JSON.stringify({ variables, operationName, extensions: { persistedQuery: { version: 1, sha256Hash } } })
  for (let attempt = 0; ; attempt++) {
    const s = await session()
    try {
      return await fetchJson<T>('https://api-partner.spotify.com/pathfinder/v2/query', {
        method: 'POST',
        body,
        headers: { ...playerHeaders(s), 'content-type': 'application/json' },
      })
    } catch (error) {
      if (attempt === 0 && error instanceof HttpStatusError && error.status === 401) {
        await kept.delete()
        continue
      }
      if (error instanceof HttpStatusError) throw new ProviderFailure('unavailable', { message: error.message })
      throw error
    }
  }
}

/** What Spotify's service for its own players answers at a path, or null
 * when it has nothing there. */
export async function player(path: string, responseEncoding?: NetRequest['responseEncoding']): Promise<string | null> {
  const headers = { ...playerHeaders(await session()), 'app-platform': 'WebPlayer' }
  const answer = await fetchResponse(`https://spclient.wg.spotify.com/${path}`, { headers, responseEncoding })
  return answer.status === 200 ? answer.body : null
}
