// A lesson shows the code that runs it: the part of its file between
// `// #region example` and `// #endregion`, as an editor folds it. What is
// outside (the practice wrapper, how Playground hears the example) is not shown.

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
