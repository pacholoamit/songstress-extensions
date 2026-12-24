// Apple Music's lyrics, synced, with the listener's own Media User Token:
// TTML, its background vocals, translations and pronunciations with it.
//
// From the Mornye "apple-music" extension 1.5.9 (Copyright 2026 zarzet,
// LGPL-3.0-only; see NOTICE).

import { fetchJson, HttpStatusError, ProviderFailure, unescapeHtml, type LyricsLine, type LyricsResult, type TrackQuery } from 'songstress/server'
import { s, type Listing } from './catalogue'
import { API, playerHeaders, setting, storefront } from './session'
import { findForWords } from './song'

/** A TTML time ("1.5", "00:01.500", "01:02:03.456", "3.5s") in seconds; -1
 * when it reads as none. */
function seconds(value: string): number {
  const v = value.trim().replace(/s$/, '')
  if (!v) return -1
  const parts = v.split(':').map(Number)
  if (parts.some((p) => !Number.isFinite(p))) return -1
  return parts.reduce((total, part) => total * 60 + part, 0)
}

/** The TTML attributes read, each by its own pattern. */
const ATTRIBUTES = {
  begin: /\bbegin="([^"]*)"/,
  'itunes:key': /\bitunes:key="([^"]*)"/,
  'xml:lang': /\bxml:lang="([^"]*)"/,
  for: /\bfor="([^"]*)"/,
} as const

function attribute(tag: string, name: keyof typeof ATTRIBUTES): string {
  return ATTRIBUTES[name].exec(tag)?.[1] ?? ''
}

const plain = (fragment: string): string =>
  unescapeHtml(fragment.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()

/** The spans of one role (x-bg, x-translation, x-roman) in a line, and
 * what is left without them. Background vocals may nest spans, so spans
 * are matched by depth. */
const ROLES = {
  'x-bg': /<span[^>]*ttm:role="x-bg"[^>]*>/,
  'x-translation': /<span[^>]*ttm:role="x-translation"[^>]*>/,
  'x-roman': /<span[^>]*ttm:role="x-roman"[^>]*>/,
} as const

function takeRole(content: string, role: keyof typeof ROLES): { taken: { lang: string; text: string }[]; rest: string } {
  const taken: { lang: string; text: string }[] = []
  let rest = content
  for (let guard = 0; guard < 50; guard++) {
    const open = ROLES[role].exec(rest)
    if (!open) break
    let depth = 1
    let at = open.index + open[0].length
    const tags = /<\/?span\b[^>]*>/g
    tags.lastIndex = at
    let end = rest.length
    for (let tag = tags.exec(rest); tag; tag = tags.exec(rest)) {
      depth += tag[0].startsWith('</') ? -1 : 1
      if (depth === 0) {
        end = tag.index
        at = tag.index + tag[0].length
        break
      }
    }
    taken.push({ lang: attribute(open[0], 'xml:lang').toLowerCase(), text: plain(rest.slice(open.index + open[0].length, end)) })
    rest = rest.slice(0, open.index) + ' ' + rest.slice(at)
  }
  return { taken, rest }
}

/** The texts the head keeps for each line key, of one kind (translation,
 * transliteration), in the language asked. */
const HEAD_BLOCKS = {
  translation: /<translation\b([^>]*)>([\s\S]*?)<\/translation>/gi,
  transliteration: /<transliteration\b([^>]*)>([\s\S]*?)<\/transliteration>/gi,
} as const

function headTexts(ttml: string, kind: keyof typeof HEAD_BLOCKS, lang: string): Map<string, string> {
  const out = new Map<string, string>()
  if (!lang) return out
  for (const block of ttml.matchAll(HEAD_BLOCKS[kind])) {
    if (!attribute(block[1]!, 'xml:lang').toLowerCase().startsWith(lang)) continue
    for (const entry of block[2]!.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/gi)) {
      const key = attribute(entry[1]!, 'for')
      if (key) out.set(key, plain(takeRole(entry[2]!, 'x-bg').rest))
    }
  }
  return out
}

/** The languages a line is wanted in beside its own, and the head's texts in
 * them by line. */
interface Asked {
  translation: string
  pronunciation: string
  translated: Map<string, string>
  romanized: Map<string, string>
}

/** A line's words with its background vocals, in brackets unless they are. */
function wordsOf(bg: { taken: { text: string }[] }, rest: string): string {
  const words = plain(rest)
  const sung = bg.taken.map((t) => plain(takeRole(takeRole(t.text, 'x-translation').rest, 'x-roman').rest)).filter(Boolean).join(' ')
  if (!sung) return words
  return /^\(.*\)$/.test(sung) ? `${words} ${sung}` : `${words} (${sung})`
}

/** One <p>'s lines: its words, then its translation and pronunciation in
 * the languages asked, each from when it is sung. */
function paragraphLines(attributes: string, content: string, asked: Asked): LyricsLine[] {
  const start = seconds(attribute(attributes, 'begin'))
  const key = attribute(attributes, 'itunes:key')
  const bg = takeRole(content, 'x-bg')
  const tr = takeRole(bg.rest, 'x-translation')
  const ro = takeRole(tr.rest, 'x-roman')
  const text = wordsOf(bg, ro.rest)
  if (!text) return []
  const at = start >= 0 ? { startS: start } : {}
  const inLanguage = (taken: { lang: string; text: string }[], lang: string, head: Map<string, string>) =>
    lang ? taken.find((t) => t.lang.startsWith(lang))?.text || head.get(key) : ''
  const extra = [inLanguage(tr.taken, asked.translation, asked.translated), inLanguage(ro.taken, asked.pronunciation, asked.romanized)]
  return [{ text, ...at }, ...extra.filter((line): line is string => !!line).map((line) => ({ text: line, ...at }))]
}

/** Apple's TTML as lines: each line's words and background vocals, from
 * when it is sung; a translation or a pronunciation in the language asked
 * as a line of its own at the same time. */
function ttmlLines(ttml: string, translation: string, pronunciation: string): LyricsLine[] {
  const asked = { translation, pronunciation, translated: headTexts(ttml, 'translation', translation), romanized: headTexts(ttml, 'transliteration', pronunciation) }
  const body = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(ttml)?.[1] ?? ''
  return [...body.matchAll(/<p\s([^>]*)>([\s\S]*?)<\/p>/gi)].flatMap((p) => paragraphLines(p[1]!, p[2]!, asked))
}

/** One kind of a song's lyrics, "" when it has none. */
async function ttmlOf(address: string, headers: Record<string, string>): Promise<string> {
  try {
    const answer = await fetchJson<Listing>(address, { headers })
    return s(answer.data?.[0]?.attributes?.ttml)
  } catch (error) {
    if (!(error instanceof HttpStatusError)) throw error
    if (error.status !== 401 && error.status !== 403) return ''
    throw new ProviderFailure('sign-in-required', { message: 'Apple Music refused the Media User Token: set it again' })
  }
}

export async function lyrics(song: TrackQuery): Promise<LyricsResult> {
  const userToken = await setting('mediaUserToken')
  const id = userToken ? (await findForWords(song))?.id : undefined
  if (!id) return { status: 'none' }
  const headers = { ...(await playerHeaders()), 'media-user-token': userToken }
  const at = `${API}/${await storefront()}/songs/${id}`
  const ttml = (await ttmlOf(`${at}/syllable-lyrics`, headers)) || (await ttmlOf(`${at}/lyrics`, headers))
  const lines = ttmlLines(ttml, (await setting('lyricsTranslation')).toLowerCase(), (await setting('lyricsPronunciation')).toLowerCase())
  if (lines.length === 0) return { status: 'none' }
  const synced = lines.every((line) => line.startS !== undefined)
  return { status: 'found', synced, lines: synced ? lines : lines.map((line) => ({ text: line.text })) }
}
