// An extension's code as the bundler's own parser reads it (rolldown/utils' parseSync, a dependency already):
// where its comments and its literals are, so what reads code by pattern never reads either of them as code.

import { parseSync } from 'rolldown/utils'

/** Where a comment or a literal stands in a text: from `start`, up to `end`. */
type Span = readonly [start: number, end: number]

/** The text with each comment blanked to as many spaces (its newlines kept), so a place keeps its line. A file
 * that does not parse keeps the comments found before its fault. */
export function withoutComments(file: string, text: string): string {
  let out = ''
  let from = 0
  for (const { start, end } of parseSync(file, text).comments) {
    out += text.slice(from, start) + text.slice(start, end).replace(/[^\n]/g, ' ')
    from = end
  }
  return out + text.slice(from)
}

/** Every literal's span in an AST: a string's, a number's, a regular expression's and a template's parts. */
function literalSpans(node: unknown, spans: Span[]): Span[] {
  if (node === null || typeof node !== 'object') return spans
  if (Array.isArray(node)) {
    for (const item of node) literalSpans(item, spans)
    return spans
  }
  const { type, start, end } = node as { type?: unknown; start?: unknown; end?: unknown }
  if ((type === 'Literal' || type === 'TemplateElement') && typeof start === 'number' && typeof end === 'number') spans.push([start, end])
  for (const value of Object.values(node)) literalSpans(value, spans)
  return spans
}

/** Whether a place of bundled code (a module's, as its bundler wrote it) is inside a literal or a comment; of code
 * that does not parse, nothing is known: its fault, as the parser says it. */
export function insideLiteral(code: string): { inside: (at: number) => boolean } | { fault: string } {
  const parsed = parseSync('bundle.mjs', code, { sourceType: 'module' })
  const [error] = parsed.errors
  if (error) return { fault: error.message }
  const spans = literalSpans(parsed.program, parsed.comments.map(({ start, end }) => [start, end] as const))
  return { inside: (at) => spans.some(([start, end]) => at >= start && at < end) }
}
