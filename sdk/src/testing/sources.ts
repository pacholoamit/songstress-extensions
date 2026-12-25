// A source on the mock host (`host.provider(kind, id)`).
//
// - Without a manifest it is what the code registered, as 0.1.16 handed it
//   back: nothing wrapped, refused or added.
// - With one it is asked as the server asks it (apps/pocketbase's
//   internal/extensions/providers.go: Provide, askable), and refused in the
//   server's words, never called, where the declaration does not offer it: a
//   source contributes.providers does not declare (`no-source`), a method
//   its declaration does not offer (a lookup of a type it does not list, a
//   metadata or an artwork method it does not support, a recommend mode:
//   `not-offered`), a play provider the admin turned off (`host.setPlay`), a
//   scrobble for a member the extension may not hear (listening.read asked,
//   granted, and the member's yes). The defaults are the mock's own, so
//   permissive: play is on, every member said yes unless the test names
//   their yeses. The context is told last (`{}` when the test gives none),
//   a similarArtists limit is held to 1 to 50 and the answer cut to it.
// - What the source answers or throws passes through as it is, a sync
//   answer sync and a throw as thrown: the source is what the test is about.
//
// Not modelled: the deadlines (10, 15 and 25 seconds: no clock here), how
// the server answers a throw (`provider-failed`, its code or `broken`), and
// its reading of an answer (answers.go) past the cut.

import type { Destination } from '../api/index'
import type { MockManifest } from './host'
import { MEMBER } from './work'

/** Each kind's methods, with what the declaration must say for one to be asked: a type, a support, a mode ("" for the
 * kind alone). The server's kindMethods (providers.go), the SDK's provider interfaces (api/providers.ts). */
const KIND_METHODS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  search: { search: '' },
  lookup: { track: 'track', album: 'album', artist: 'artist', playlist: 'playlist' },
  links: { resolve: '' },
  lyrics: { find: '' },
  metadata: { releases: 'discography', topTracks: 'discography', releaseTracks: 'discography', enrich: 'enrich' },
  artwork: { artistPhoto: 'artist-photo', albumCover: 'album-cover' },
  artistInfo: { biography: 'biography', similarArtists: 'similar' },
  scrobble: { scrobble: '', nowPlaying: '' },
  recommend: { similarTracks: 'track', artistRadio: 'artist', contextMix: 'context' },
  play: { resolve: '' },
  download: { check: '', locate: '' },
}

/** The methods told a limit before the context. */
const WITH_LIMIT: ReadonlySet<string> = new Set(['artistInfo.similarArtists', 'recommend.similarTracks', 'recommend.artistRadio', 'recommend.contextMix'])

/** The most similar artists a source is asked for, and answers (answers.go, maxSimilar). */
const MAX_SIMILAR = 50

/** A refusal of the server's, as the mock throws it: its code and its sentence. */
class Refused extends Error {
  override readonly name = 'Refused'
  constructor(
    readonly code: 'no-source' | 'not-offered',
    message: string,
  ) {
    super(message)
  }
}

/** One source's declaration under a kind, as far as the asking reads it. */
interface Declared {
  readonly id: string
  readonly name?: string
  readonly types?: readonly string[]
  readonly supports?: readonly string[]
  readonly modes?: readonly string[]
}

/** A source of the manifest: what it is called, and its declaration under each kind it is declared under. */
interface Source {
  readonly name: string
  readonly kinds: ReadonlyMap<string, Declared>
}

/** A name or an id as the server's sentences quote one (strconv.Quote). */
const quote = (text: string) => JSON.stringify(text)

/** The manifest's sources by id, as the server reads them (sourcesOf): called by the name a declaration gives (the
 * last of the kinds in order), else the extension's. */
function sourcesOf(manifest: MockManifest, extension: string): Map<string, Source> {
  const providers = ((manifest.contributes as { providers?: Record<string, readonly Declared[]> } | undefined)?.providers ?? {}) as Record<string, readonly Declared[]>
  const found = new Map<string, { name: string; kinds: Map<string, Declared> }>()
  for (const kind of Object.keys(providers).sort()) {
    for (const declared of providers[kind] ?? []) {
      const source = found.get(declared.id) ?? { name: extension, kinds: new Map<string, Declared>() }
      source.kinds.set(kind, declared)
      if (declared.name) source.name = declared.name
      found.set(declared.id, source)
    }
  }
  return found
}

/** Whether a declaration lets `method` be asked (providers.go, offers). */
function offers(declared: Declared, kind: string, method: string): boolean {
  const need = KIND_METHODS[kind]?.[method]
  if (need === undefined) return false
  if (need === '') return true
  const listed = kind === 'lookup' ? declared.types : kind === 'recommend' ? declared.modes : declared.supports
  return listed?.includes(need) === true
}

/** Holds a page that opens to what the manifest declares: Songstress's page of what a source finds
 * (`{ catalog, source, id }`) opens for one of the extension's own sources that looks that kind up
 * (testdata/data/catalog-taps.json). The server takes any other tap out before an app sees it; here the test fails and
 * says why. Any page opens without a manifest. */
export function mayOpen(manifest: MockManifest | undefined, to: Destination): void {
  if (!manifest || !('catalog' in to)) return
  const extension = manifest.name ?? manifest.id ?? 'The extension'
  const lookup = sourcesOf(manifest, extension).get(to.source)?.kinds.get('lookup')
  if (lookup && offers(lookup, 'lookup', to.catalog)) return
  const what = to.catalog === 'playlist' ? 'a playlist' : `an ${to.catalog}`
  throw new Error(`${extension} has no source ${quote(to.source)} that looks ${what} up, so Songstress opens no page for this tap (contributes.providers.lookup)`)
}

/** A similarArtists limit as the server holds it (withinLimit): 1 to 50, 50 when none or out of range. */
const limitOf = (asked: unknown): number => (typeof asked === 'number' && asked >= 1 && asked < MAX_SIMILAR ? Math.trunc(asked) : MAX_SIMILAR)

/** What the asking reads of the mock host: the manifest, whether it asks for a permission, and whether a member holds
 * one (the admin's grant and their yes). */
export interface AskingParts {
  readonly manifest: MockManifest | undefined
  readonly asks: (permission: string) => boolean
  readonly holds: (permission: string, userId: string) => boolean
}

/** The member a play is for: the context's, else the play's own, else the mock's member (a scrobble is always for
 * one on the server). */
function memberOf(args: readonly unknown[], context: { userId?: string }): string {
  const play = (args[0] ?? {}) as { userId?: unknown }
  if (context.userId) return context.userId
  return typeof play.userId === 'string' && play.userId !== '' ? play.userId : MEMBER
}

/** An answer cut to `limit` once it comes, a promise's or any thenable's too. */
function cut(answer: unknown, limit: number): unknown {
  const kept = (list: unknown) => (Array.isArray(list) ? list.slice(0, limit) : list)
  return typeof (answer as { then?: unknown } | null)?.then === 'function' ? Promise.resolve(answer).then(kept) : kept(answer)
}

/** The sources of a mock host: each asked as the server asks it when there is a manifest, and the admin's switch for
 * play. */
export function createSources(parts: AskingParts) {
  const { manifest } = parts
  const extension = manifest?.name ?? manifest?.id ?? 'The extension'
  const playOff = new Set<string>()
  /** Why the server would not ask this, in its words; none when it would. */
  const refusal = (manifest: MockManifest, kind: string, id: string, method: string, userId: string): Refused | undefined => {
    const source = sourcesOf(manifest, extension).get(id)
    if (!source) return new Refused('no-source', `${extension} has no source ${quote(id)}.`)
    const declared = source.kinds.get(kind)
    if (!declared || !offers(declared, kind, method)) return new Refused('not-offered', `${source.name} does not offer ${kind}.${method}.`)
    if (kind === 'play' && playOff.has(id)) return new Refused('not-offered', `Playing from ${source.name} is switched off.`)
    const hears = parts.asks('listening.read') && parts.holds('listening.read', userId)
    if (kind === 'scrobble' && !hears) return new Refused('not-offered', `${source.name} may not hear this member's plays.`)
    return undefined
  }
  /** One method asked: refused, or called with what the server hands it, its answer as it gave it. A refusal always
   * comes back as a rejected promise, a sync method's too: the server's answer is never at once, and a test reads it
   * with `await expect(…).rejects`. */
  const ask = (manifest: MockManifest, kind: string, id: string, method: string, call: (args: unknown[]) => unknown, args: readonly unknown[]): unknown => {
    const before = WITH_LIMIT.has(`${kind}.${method}`) ? 2 : 1
    const context = (args[before] ?? {}) as { userId?: string }
    const refused = refusal(manifest, kind, id, method, memberOf(args, context))
    if (refused) return Promise.reject(refused)
    const given = Array.from({ length: before }, (_, at) => args[at])
    const limit = kind === 'artistInfo' && method === 'similarArtists' ? limitOf(given[1]) : undefined
    if (limit !== undefined) given[1] = limit
    const answer = call([...given, context])
    return limit === undefined ? answer : cut(answer, limit)
  }
  return {
    /** What the code registered as `id`'s `kind`: itself without a manifest, else each method asked as the server
     * asks it. */
    asked<Provider>(kind: string, id: string, provider: Provider): Provider {
      if (!manifest) return provider
      return new Proxy(provider as object, {
        get(target, method, receiver) {
          const value: unknown = Reflect.get(target, method, receiver)
          if (typeof method !== 'string' || typeof value !== 'function') return value
          return (...args: unknown[]) => ask(manifest, kind, id, method, (given) => (value as (...given: unknown[]) => unknown).apply(target, given), args)
        },
      }) as Provider
    },
    /** The admin turns a source's play provider on or off (providers.go, SetPlay): on until turned off, as the mock
     * grants what is asked. */
    setPlay(source: string, on: boolean): void {
      if (manifest && !sourcesOf(manifest, extension).get(source)?.kinds.has('play')) throw new Refused('not-offered', `${extension} has no play provider ${quote(source)}.`)
      if (on) playOff.delete(source)
      else playOff.add(source)
    },
  }
}
