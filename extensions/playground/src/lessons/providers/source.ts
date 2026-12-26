// #region example
import { songstress, type ProviderContext } from 'songstress/server'

// Playground's own choice, not a rule of Songstress: its practice source
// is registered for real, but answers no search until a member turns its
// lesson on. A source of yours answers everyone the admin's order reaches.
const TURNED_ON_BY: Record<string, string> = {
  catalogue: 'provider-search', scrobble: 'provider-scrobble',
}

// What a card of the Catalogue shelf opens is answered always: only who
// pressed one knows its id.
const OPENED_BY_ID = ['album', 'artist']

// What "nothing" is for each method: an empty list or null, as the
// contract says, and "none" for lyrics.
const NOTHING: Record<string, unknown> = {
  search: {}, find: { status: 'none' }, check: { available: false },
  releases: [], topTracks: [], releaseTracks: [], similarArtists: [],
  similarTracks: [], artistRadio: [], contextMix: [],
}

/** Whether the member asking turned the lesson of this part on. */
async function turnedOn(part: string, context: ProviderContext) {
  const lesson = TURNED_ON_BY[part]
  if (!lesson || !context.userId) return false
  const kept = await songstress.storage.get<{ on?: boolean }>(
    `lesson/${lesson}`, { userId: context.userId })
  return kept?.on === true
}

/** The provider, each method answering only while its lesson is on. */
export function practiceOnly<Provider extends object>(
  part: string, provider: Provider): Provider {
  inPlace[part] = provider
  const methods = Object.entries(provider) as [string, Method][]
  return Object.fromEntries(methods.map(([name, method]) => [name,
    async (...args: unknown[]) => OPENED_BY_ID.includes(name)
      || await turnedOn(part, args.at(-1) as ProviderContext)
      ? method.apply(provider, args) : NOTHING[name] ?? null,
  ])) as Provider
}
// #endregion

type Method = (...args: unknown[]) => unknown

/** Each practice part as written, unguarded, for the lessons to run in place (the providers lesson's server.ts). */
export const inPlace: Record<string, object> = {}
