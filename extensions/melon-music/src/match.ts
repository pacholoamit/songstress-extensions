// Whether a song of Melon's is the one a library has, as far as names say.
//
// Melon writes a name in Korean, in Latin letters, or in both ("태연
// (TAEYEON)", "다시 만난 세계 (Into The New World)"), and a library's tags have
// one or the other. So two names are compared script by script: they are the
// same when they share a script and no script they share says otherwise.

import { foldText } from 'songstress/server'

/** `unknown` is for two names that share no script: "IU" may be "아이유". */
export type Likeness = 'same' | 'other' | 'unknown'

/** Latin letters and digits, Hangul, and the letters of Japanese and Chinese. */
const SCRIPTS = [/[a-z0-9]+/g, /[가-힣]+/g, /[ぁ-ヿ㐀-鿿]+/g]

/** A name's letters in each script, "" for one it is not written in. */
function spellings(name: string): string[] {
  const folded = foldText(name)
  return SCRIPTS.map((script) => (folded.match(script) ?? []).join(''))
}

function compare(a: string, b: string): Likeness {
  const others = spellings(b)
  const shared = spellings(a).flatMap((spelling, i) => (spelling && others[i] ? [spelling === others[i]] : []))
  if (shared.length === 0) return 'unknown'
  return shared.every(Boolean) ? 'same' : 'other'
}

/** Who else is on a song, which its title says in brackets. */
const CREDIT = /\s*[([]\s*(?:feat|ft|with|prod)\b[^)\]]*[)\]]/gi

/** A title without its credits: what the song is called. */
export function plainTitle(title: string): string {
  return title.replace(CREDIT, '').trim() || title
}

/** The words that make a title another recording of its song, or its words in another language. */
const VERSION = /\b(?:acoustic|chinese|demo|edit|english|extended|instrumental|japanese|karaoke|korean|live|mix|mr|remix|slowed|sped|version)\b/g

/** A title as two are compared: Melon shortens "version" and "instrumental". */
function titleOf(title: string): { name: string; version: string } {
  const name = foldText(plainTitle(title)).replace(/\bver\b/g, 'version').replace(/\binst\b/g, 'instrumental')
  return { name, version: (name.match(VERSION) ?? []).sort().join(' ') }
}

/** The same recording's title. One written in another script altogether says nothing, so it is not. */
export function sameTitle(wanted: string, offered: string): boolean {
  const [a, b] = [titleOf(wanted), titleOf(offered)]
  return a.version === b.version && compare(a.name, b.name) === 'same'
}

/** Whether one of the artists offered is one of those a credit names. */
export function artistLikeness(credit: string, offered: string[]): Likeness {
  const wanted = [credit, ...credit.split(/[,;&]|\s(?:feat|ft)\.?\s/i)].filter((name) => foldText(name))
  const found = wanted.flatMap((name) => offered.map((artist) => compare(name, artist)))
  if (found.includes('same')) return 'same'
  return found.includes('unknown') ? 'unknown' : 'other'
}
