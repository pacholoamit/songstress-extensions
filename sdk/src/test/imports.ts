// What a module brings with it into a bundler that does not tree-shake
// (Metro, the phones'): the lean entries (songstress/prose, songstress/ui)
// are held to reaching nothing but their own few files.

import { existsSync, readFileSync } from 'node:fs'
import ts from 'typescript'

/** The modules a file's statements take values from, as TypeScript parses
 * it: every import and re-export but an `import type` or `export type`, which
 * leaves nothing in the output. A doc comment's example is no import. */
export function valueImportsOf(file: URL): string[] {
  const source = ts.createSourceFile(file.pathname, readFileSync(file, 'utf8'), ts.ScriptTarget.ES2022)
  const modules = source.statements.flatMap((statement) => {
    const typeOnly = ts.isImportDeclaration(statement) ? statement.importClause?.isTypeOnly === true : ts.isExportDeclaration(statement) && statement.isTypeOnly
    const from = (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) && statement.moduleSpecifier
    return from && ts.isStringLiteral(from) && !typeOnly ? [from.text] : []
  })
  return [...new Set(modules)]
}

/** The file a relative import names: TypeScript first, then JavaScript (the
 * runtime's preact.js, whose types are written beside it). */
function sourceOf(module: string, from: URL): URL {
  const found = ['.ts', '.tsx', '.js'].map((extension) => new URL(`${module}${extension}`, from)).find((url) => existsSync(url))
  if (!found) throw new Error(`${from.pathname} imports ${module}, which is no file of the package`)
  return found
}

/** Every file of the package a module reaches by its value imports, itself
 * included, by its path from the package's src/: what a bundler that does not
 * tree-shake takes with it. An import of another package is named as it is. */
export function valuesReachedFrom(file: URL): string[] {
  const src = new URL('../', import.meta.url)
  const reached = new Set<string>()
  const visit = (at: URL) => {
    const name = at.pathname.slice(src.pathname.length)
    if (reached.has(name)) return
    reached.add(name)
    for (const module of valueImportsOf(at)) {
      if (module.startsWith('.')) visit(sourceOf(module, at))
      else reached.add(module)
    }
  }
  visit(file)
  return [...reached].sort()
}
