// What asking Apple's catalogue takes: the country chosen, and the developer
// token of Apple's web player. Its public catalogue API
// (amp-api.music.apple.com) takes the token music.apple.com's own page embeds,
// or its script holds (findInAnswer: the script is larger than the extension
// host answers in one request).
//
// From the Mornye "apple-music" extension 1.5.9 (Copyright 2026 zarzet,
// LGPL-3.0-only; see NOTICE).

import { base64Text, fetchJson, findInAnswer, HttpStatusError, KeptValue, nullIfMissing, ProviderFailure, queryString, songstress } from 'songstress/server'

export const API = 'https://amp-api.music.apple.com/v1/catalog'
const HOUR_MS = 60 * 60 * 1000
/** What a desktop browser sends: Apple answers it as it answers one. */
const AGENT = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' }

export async function setting(key: string): Promise<string> {
  const value = await songstress.settings.get<string>(key).catch(() => null)
  return typeof value === 'string' ? value.trim() : ''
}

export async function storefront(): Promise<string> {
  const chosen = (await setting('storefront')).toLowerCase()
  return /^[a-z]{2}$/.test(chosen) ? chosen : 'us'
}

// ── the developer token ─────────────────────────────────────────────────────

const JWT = /([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/
const WEB_PLAY_HEADERS = ['eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6IldlYlBsYXlLaWQifQ.', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiIsImtpZCI6IldlYlBsYXlLaWQifQ.']
const token = new KeptValue<string>('developer-token')

/** The token's own expiry, five minutes early; twelve hours when it says
 * none. */
function expiryOf(jwt: string): number {
  try {
    const claims = JSON.parse(base64Text(jwt.split('.')[1] ?? '')) as { exp?: number }
    if (typeof claims.exp === 'number') return claims.exp * 1000 - 5 * 60 * 1000
  } catch {
    // An unreadable token is used until Apple refuses it.
  }
  return Date.now() + 12 * HOUR_MS
}

/** A JWT that starts with the WebPlayKid header, found by searching. */
function webPlayToken(code: string): string | null {
  for (const head of WEB_PLAY_HEADERS) {
    const at = code.indexOf(head)
    if (at === -1) continue
    const found = /^[A-Za-z0-9_.-]+/.exec(code.slice(at))?.[0] ?? ''
    if (found.split('.').length === 3) return found
  }
  return null
}

/** The developer token in music.apple.com's page: an embed's devToken, the
 * token written in the page, or in its first script bundles. */
async function findToken(): Promise<{ value: string; until: number }> {
  // The page's scripts are gathered while it is read for the token itself.
  const bundles = new Set<string>()
  const inPage = (page: string): string | null => {
    for (const [, bundle] of page.matchAll(/src="(\/assets\/[^"]*\.js)"/g)) if (!bundle!.includes('-legacy')) bundles.add(bundle!)
    return /devToken=([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/.exec(page)?.[1] ?? webPlayToken(page)
  }
  let found = await findInAnswer('https://music.apple.com/us/browse', inPage, { headers: AGENT }).catch((error: unknown) => {
    throw error instanceof HttpStatusError ? new ProviderFailure('unavailable', { message: error.message }) : error
  })
  for (const bundle of [...bundles].slice(0, 6)) {
    if (found) break
    found = await findInAnswer(`https://music.apple.com${bundle}`, webPlayToken, { headers: AGENT }).catch(() => null)
  }
  if (!found || !JWT.test(found)) throw new ProviderFailure('unavailable', { message: "music.apple.com's page held no developer token" })
  return { value: found, until: expiryOf(found) }
}

/** What Apple's web player sends with each request, its token beside it. */
export async function playerHeaders(): Promise<Record<string, string>> {
  return { ...BROWSER, authorization: `Bearer ${await token.getOr(findToken)}` }
}

const BROWSER = { ...AGENT, origin: 'https://music.apple.com', referer: 'https://music.apple.com/' }

/** One of the catalogue's answers for the storefront, or null for a 404. A
 * token Apple refuses is fetched again, once. */
export async function catalog<T>(path: string, params: Record<string, string | number | undefined>, front?: string): Promise<T | null> {
  return catalogAt<T>(`${API}/${front ?? (await storefront())}/${path}?${queryString(params)}`)
}

export async function catalogAt<T>(where: string): Promise<T | null> {
  for (let attempt = 0; ; attempt++) {
    const headers = await playerHeaders()
    try {
      return await nullIfMissing(() => fetchJson<T>(where, { headers }), [400, 404])
    } catch (error) {
      if (attempt === 0 && error instanceof HttpStatusError && error.status === 401) {
        await token.delete()
        continue
      }
      if (error instanceof HttpStatusError) throw new ProviderFailure('unavailable', { message: error.message })
      throw error
    }
  }
}
