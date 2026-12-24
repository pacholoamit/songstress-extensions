// A lesson shows the code that runs it: the part of its file between
// `// #region example` and `// #endregion`, as an editor folds it. What is
// outside (the practice wrapper, how Playground hears the example) is not shown.
// A manifest piece too long for one region shows in parts, each its own tab:
// a part names the paths of the JSON it holds.

import type { CodePart } from './types'

/** The part of `source` between `// #region <name>` and the `// #endregion`
 * after it, lines whole and their common indentation taken off; the whole
 * file, trimmed, when it has no such region. */
export function region(source: string, name = 'example'): string {
  const lines = source.split('\n')
  const start = lines.findIndex((line) => line.trim() === `// #region ${name}`)
  if (start < 0) return source.trim()
  const end = lines.findIndex((line, index) => index > start && line.trim() === '// #endregion')
  const inside = lines.slice(start + 1, end < 0 ? undefined : end)
  const indent = Math.min(...inside.filter((line) => line.trim() !== '').map((line) => line.length - line.trimStart().length))
  return inside
    .map((line) => line.slice(Number.isFinite(indent) ? indent : 0))
    .join('\n')
    .trim()
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

/** Only the paths named of a JSON value (`contributes.menus.song/context`),
 * each with the objects above it, in the order named. */
export function jsonPart(value: Json, paths: readonly string[]): Json {
  const out: { [key: string]: Json } = {}
  for (const path of paths) {
    const keys = path.split('.')
    let from: Json | undefined = value
    let into = out
    for (const [at, key] of keys.entries()) {
      from = typeof from === 'object' && from !== null && !Array.isArray(from) ? from[key] : undefined
      if (from === undefined) throw new Error(`The JSON holds no ${path}`)
      if (at === keys.length - 1) into[key] = from
      else into = (into[key] ??= {}) as { [key: string]: Json }
    }
  }
  return out
}

/** What a code tab shows of its file's text: a code file's region, a JSON
 * file printed with two spaces (only its part's paths, when it names them). */
export function shownOf(part: CodePart, source: string): string {
  if (!part.file.endsWith('.json')) return region(source)
  const value = JSON.parse(source) as Json
  return JSON.stringify(part.paths ? jsonPart(value, part.paths) : value, null, 2)
}

/** A code tab's id on the page: its file, and its part's title when the file shows in parts. */
export const tabId = (part: CodePart) => (part.paths ? `${part.file}#${part.tab}` : part.file)
