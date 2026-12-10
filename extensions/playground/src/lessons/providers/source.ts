// #region example
import { songstress, type ProviderContext } from 'songstress/server'

// Playground's own choice, not a rule of Songstress: its practice source
// is registered for real, but answers nothing until a member turns its
// lesson on. A source of yours answers everyone the admin's order reaches.
const TURNED_ON_BY: Record<string, string> = {
  catalogue: 'provider-search', scrobble: 'provider-scrobble',
}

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
    async (...args: unknown[]) => await turnedOn(part,
      args.at(-1) as ProviderContext)
      ? method.apply(provider, args) : NOTHING[name] ?? null,
  ])) as Provider
}
// #endregion

type Method = (...args: unknown[]) => unknown

/** Each practice part as written, unguarded, for the lessons to run in place (the providers lesson's server.ts). */
export const inPlace: Record<string, object> = {}

/** Registers, unless the admin did not grant what the register needs. A register refused throws at once (the
 * server's sandbox refuses it in the call), and one throw stops every lesson's server code after it in the entry,
 * which is one script. */
export function whereGranted(register: () => unknown): void {
  try {
    register()
  } catch (error) {
    if ((error as { code?: string }).code !== 'permission-denied') throw error
  }
}
