import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import * as server from './server'
import { createMockHost } from './testing'

// Every usage example in the SDK's doc comments (an `@example`, which the API
// reference on songstress.app draws under its function) is real code: each is
// taken out of its comment and compiled, as a module of its own, against the
// SDK as an extension imports it (`songstress/server`, `songstress/testing`,
// ...). An example of what runs in an entry compiles against the sandbox's
// globals and nothing else (sandbox.d.ts), as an extension's own code does;
// one of what tools and tests use (the manifest's validator, the mock host)
// against Node's. One that draws on a canvas says so by naming
// songstress/sandbox/canvas, and compiles with those drawing types (a
// worker's library) too, as a project that draws has them, in a program of
// its own: the others never see a worker's globals.

const ROOT = fileURLToPath(new URL('../', import.meta.url))

/** Where an example's code runs: an entry's sandbox, or Node (a tool, a test). */
const IN_NODE = /^src\/(manifest|testing)\//

interface Example {
  /** The file and the line its `@example` is on. */
  at: string
  code: string
  node: boolean
  /** Written in TSX (a ```tsx block): JSX of songstress/ui's components. */
  tsx: boolean
  /** Draws on a canvas: it names songstress/sandbox/canvas. */
  draws: boolean
}

function sources(): string[] {
  const files = readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .map((file) => `src/${file}`)
  return [...files.sort(), 'sandbox.d.ts']
}

const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length

/** Each `@example` of each doc comment in a file, its code out of the ```ts (or ```tsx) fence it must be in. */
function examplesIn(file: string): Example[] {
  const text = readFileSync(join(ROOT, file), 'utf8')
  const found: Example[] = []
  for (const comment of text.matchAll(/\/\*\*[\s\S]*?\*\//g)) {
    const lines = comment[0].split('\n').map((line) => line.replace(/^\s*\*(?!\/) ?/, ''))
    lines.forEach((line, index) => {
      if (!line.trimStart().startsWith('@example')) return
      const at = `${file}:${lineOf(text, comment.index) + index}`
      const open = lines[index + 1]?.trim()
      const close = lines.findIndex((candidate, after) => after > index + 1 && candidate.trim() === '```')
      if ((open !== '```ts' && open !== '```tsx') || close < 0) throw new Error(`${at}: an @example is a \`\`\`ts or \`\`\`tsx block, closed`)
      const code = lines.slice(index + 2, close).join('\n')
      found.push({ at, code, node: IN_NODE.test(file), tsx: open === '```tsx', draws: code.includes('songstress/sandbox/canvas') })
    })
  }
  return found
}

const OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2023.d.ts'],
  strict: true,
  skipLibCheck: true,
  noEmit: true,
  esModuleInterop: true,
  resolveJsonModule: true,
  allowImportingTsExtensions: true,
  // Each example is a module of its own, an import or none.
  moduleDetection: ts.ModuleDetectionKind.Force,
  // A TSX example's JSX is songstress/ui's components, as the starter's tsconfig.json has it.
  jsx: ts.JsxEmit.ReactJSX,
  jsxImportSource: 'songstress/ui',
}

/** What the compiler says of each example, as `file:line (its line n): message`. */
function compile(examples: Example[], node: boolean, draws = false): string[] {
  // Inside the package, so `songstress/server` is the package itself, through its `exports`.
  const files = new Map(examples.map((example, index) => [join(ROOT, 'src', `__example-${index}.${example.tsx ? 'tsx' : 'ts'}`), example]))
  const options = { ...OPTIONS, types: node ? ['node'] : [] }
  const host = ts.createCompilerHost(options)
  const { fileExists, readFile, getSourceFile } = host
  host.fileExists = (name) => files.has(name) || fileExists(name)
  host.readFile = (name) => files.get(name)?.code ?? readFile(name)
  host.getSourceFile = (name, version, ...rest) => {
    const example = files.get(name)
    return example ? ts.createSourceFile(name, example.code, version) : getSourceFile(name, version, ...rest)
  }
  const roots = [...files.keys(), ...(node ? [] : [join(ROOT, 'sandbox.d.ts')]), ...(draws ? [join(ROOT, 'sandbox.canvas.d.ts')] : [])]
  const program = ts.createProgram(roots, options, host)
  const said = [...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics()].map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
  for (const [name, example] of files) {
    const file = program.getSourceFile(name)!
    for (const d of [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)]) {
      const line = file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1
      said.push(`${example.at} (its line ${line}): ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`)
    }
  }
  return said
}

describe('the usage examples in the doc comments', () => {
  const files = sources()
  const examples = files.flatMap(examplesIn)

  it('are every @example the sources hold', () => {
    const written = files.reduce((count, file) => count + (readFileSync(join(ROOT, file), 'utf8').match(/^\s*\* @example$/gm)?.length ?? 0), 0)
    expect(examples.length).toBe(written)
    expect(examples.length).toBeGreaterThan(0)
  })

  // Each group is one compiler program over the SDK: seconds alone, longer on a busy machine.
  it('compile in the sandbox, against the SDK as an extension imports it', { timeout: 120_000 }, () => {
    expect(compile(examples.filter((example) => !example.node && !example.draws), false)).toEqual([])
  })

  it('compile in the sandbox with the drawing types, when they draw on a canvas', { timeout: 120_000 }, () => {
    const drawing = examples.filter((example) => example.draws)
    expect(drawing.length).toBeGreaterThan(0)
    expect(compile(drawing, false, true)).toEqual([])
  })

  it('compile in Node, for the tools and the tests', { timeout: 120_000 }, () => {
    expect(compile(examples.filter((example) => example.node), true)).toEqual([])
  })

  it('goes on past the first hundred songs, a slice a run, in the one of run.again(), and starts over once it is through', async () => {
    const code = examples.find((example) => example.code.includes('run.again()'))?.code ?? ''
    const job = /jobs\.register\('([^']+)'/.exec(code)?.[1] ?? ''
    const songs = Array.from({ length: 250 }, (_, index) => ({ id: `s${index}`, title: `Song ${index}`, artist: 'Miles Davis', year: 1950 + (index % 40) }))
    const host = createMockHost({ library: { songs } })
    runInServer(code)
    for (const time of ['the first time', 'the next time']) {
      const runs = [await host.runJob(job)]
      while (runs.at(-1)?.again && runs.length < 20) runs.push(await host.runJob(job))
      expect(runs.at(-1)?.progress.at(-1), time).toMatchObject({ done: songs.length, total: songs.length })
      expect(runs.length, time).toBe(3)
      expect(await server.songstress.storage.get('decades'), time).toEqual({ '1950s': 70, '1960s': 60, '1970s': 60, '1980s': 60 })
    }
    host.remove()
  })
})

/** Runs an example of server code as its entry loads: what it imports is the SDK itself. */
function runInServer(code: string): void {
  const { outputText } = ts.transpileModule(code, { compilerOptions: { target: OPTIONS.target, module: ts.ModuleKind.CommonJS } })
  new Function('require', 'exports', outputText)(() => server, {})
}

/** The Agent Skill's code blocks (skill/) that are whole modules of an extension's code: each imports from the SDK
 * and nothing else. A test's block imports its manifest and the runner, and stays a sketch. */
function skillExamples(): Example[] {
  const folder = join(ROOT, 'skill', 'skills', 'songstress-extensions')
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.md'))
  return files.sort().flatMap((file) => {
    const text = readFileSync(join(folder, file), 'utf8')
    // A block may stand in a list item, indented as the item is.
    return [...text.matchAll(/^( *)```(tsx?)\n([\s\S]*?)^\1```$/gm)].flatMap((block) => {
      const indent = block[1] ?? ''
      const code = (block[3] ?? '').replace(new RegExp(`^${indent}`, 'gm'), '')
      const from = [...code.matchAll(/^import [^'\n]*'([^']+)'/gm)].map((line) => line[1] ?? '')
      if (from.length === 0 || from.some((module) => !module.startsWith('songstress'))) return []
      const at = `skill/${file}:${lineOf(text, block.index)}`
      return [{ at, code, node: false, tsx: block[2] === 'tsx', draws: code.includes('songstress/sandbox/canvas') }]
    })
  })
}

// An agent copies the skill's code as it is: it compiles as an extension's entry does, in the sandbox.
describe('the code the Agent Skill shows', () => {
  const examples = skillExamples()

  it('compiles in the sandbox, against the SDK as an extension imports it', { timeout: 120_000 }, () => {
    expect(examples.filter((example) => !example.draws).length).toBeGreaterThanOrEqual(5)
    expect(compile(examples.filter((example) => !example.draws), false)).toEqual([])
  })

  it('compiles with the drawing types, when it draws on a canvas', { timeout: 120_000 }, () => {
    const drawing = examples.filter((example) => example.draws)
    expect(drawing.length).toBeGreaterThan(0)
    expect(compile(drawing, false, true)).toEqual([])
  })
})
