// net.sha256 and net.hmacSha256 as the mock host answers them: the Web
// Crypto API of the runtime a test runs in (Node, a browser), held to the
// same limits and the same answers as the server's host
// (testdata/digests.json, which a Go test reads too). The testing entry is
// typechecked in extension projects without Node's or the DOM's types, so
// the little of Web Crypto it uses is typed here.

import { SongstressError } from '../api/common'
import { base64Bytes } from '../helpers/bytes'
import { utf8Length } from '../manifest/scan'

interface Subtle {
  digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer>
  importKey(format: 'raw', key: Uint8Array, algorithm: { name: 'HMAC'; hash: 'SHA-256' }, extractable: false, usages: ['sign']): Promise<unknown>
  sign(algorithm: 'HMAC', key: unknown, data: Uint8Array): Promise<ArrayBuffer>
}

/** The most text a digest takes, and the longest key. */
const MAX_DATA = 1 << 20
const MAX_KEY = 4 << 10

function subtle(): Subtle {
  const found = (globalThis as unknown as { crypto?: { subtle?: Subtle } }).crypto?.subtle
  if (!found) throw new SongstressError('not-available', 'This runtime has no Web Crypto API for the mock host to work out a digest with.')
  return found
}

const utf8 = (text: string): Uint8Array => new (globalThis as unknown as { TextEncoder: new () => { encode(text: string): Uint8Array } }).TextEncoder().encode(text)

const hex = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('')

/** `value` as text of at most `max` UTF-8 bytes, or the refusal the server gives. */
function text(value: unknown, what: string, max: number): string {
  if (typeof value !== 'string') throw new SongstressError('invalid', `${what} is text`)
  if (utf8Length(value) > max) throw new SongstressError('limit-exceeded', `${what} is longer than ${max} bytes`)
  return value
}

/** net.sha256(data). */
export async function sha256(data: unknown): Promise<string> {
  return hex(await subtle().digest('SHA-256', utf8(text(data, 'the data', MAX_DATA))))
}

const STRICT_BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/

/** An HMAC's key as its bytes: text, or `{ hex }` or `{ base64 }`, as the server reads it. */
function keyBytes(key: unknown): Uint8Array {
  const given = (key ?? {}) as { hex?: unknown; base64?: unknown }
  // A field left out or null is absent, as the server reads it.
  const absent = (value: unknown) => value === undefined || value === null
  let bytes: Uint8Array | undefined
  if (typeof key === 'string') bytes = utf8(key)
  else if (typeof given.hex === 'string' && absent(given.base64) && /^([0-9a-fA-F]{2})*$/.test(given.hex)) {
    bytes = new Uint8Array((given.hex.match(/../g) ?? []).map((pair) => parseInt(pair, 16)))
  } else if (typeof given.base64 === 'string' && absent(given.hex) && STRICT_BASE64.test(given.base64)) {
    // Standard base64 with its padding, as strictly as the server decodes it.
    bytes = base64Bytes(given.base64)
  }
  if (!bytes) throw new SongstressError('invalid', 'the key is text, { hex } or { base64 }')
  if (bytes.length === 0) throw new SongstressError('invalid', 'the key is empty')
  if (bytes.length > MAX_KEY) throw new SongstressError('limit-exceeded', `the key is longer than ${MAX_KEY} bytes`)
  return bytes
}

/** net.hmacSha256(key, data). */
export async function hmacSha256(key: unknown, data: unknown): Promise<string> {
  const crypto = subtle()
  const secret = await crypto.importKey('raw', keyBytes(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.sign('HMAC', secret, utf8(text(data, 'the data', MAX_DATA))))
}
