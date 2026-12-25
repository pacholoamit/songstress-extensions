// What `songstress check` warns of beside the rest: a register the code
// makes as its entry loads (at a module's top level, with nothing around it
// that might not run it) for a permission songstress.json does not ask for.
// On the server it throws as the entry loads, in the words below (the
// engine's refuseGrant), and nothing of the server side runs; in an app a
// hook so registered is never told, its one line naming the same
// (testdata/data/refused-registers.json). A register that might not run, in
// a function, behind an `if`, a `try`, a condition or `?.`, is left alone:
// the code may guard it, and check never warns of what it cannot see run.

import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { parseSync } from 'rolldown/utils'
import type { Finding } from './check.ts'
import { sourcesOf } from './installed.ts'

type Side = 'server' | 'client'

/** A node of the bundler's parser's tree, as far as this reads it. */
interface Node {
  readonly type: string
  readonly start: number
  readonly [key: string]: unknown
}

/** One register the code makes as its entry loads, and where it starts. */
interface Made {
  readonly member: string
  readonly permission: string
  readonly side: Side
  readonly at: number
}

/** The hooks that hear a member, by side and by the permission each needs (the manifest rules' HOOK_PERMISSIONS;
 * registers.test.ts holds this to the API's own table). */
const HEARS: Readonly<Record<Side, Readonly<Record<string, readonly string[]>>>> = {
  server: {
    'listening.read': ['onPlay', 'onScrobble', 'onFavorite', 'onRating'],
    'library.read': ['onPlaylistChange', 'onLibraryChange', 'onScanComplete', 'onAcquired', 'onAcquireFailed'],
    'users.read': ['onUserChange', 'onJamChange'],
  },
  client: {
    'listening.read': ['onPlay', 'onPause', 'onTrackChange', 'onSeek', 'onQueueChange', 'onProgress', 'onPlaybackState', 'onShuffleChange', 'onRepeatChange', 'onLyricsLine', 'onNavigate', 'onFavorite'],
  },
}

/** The server's registers that need a permission besides its hooks; a provider of any kind needs `providers`. */
const SERVER_REGISTERS: Readonly<Record<string, string>> = { 'jobs.register': 'jobs', 'routes.register': 'routes', 'signIn.register': 'secrets' }

/** The SDK's entries whose `songstress` registers, and the side whose API each is. */
const ENTRIES: Readonly<Record<string, Side>> = { 'songstress/server': 'server', 'songstress/client': 'client' }

/** The nodes whose parts run as soon as they do: a register reached through these alone, from a module's top, runs as
 * the entry loads. An assignment runs its value only with `=` (`||=` and the like may not). */
const AT_ONCE: ReadonlySet<string> = new Set([
  'Program',
  'ExpressionStatement',
  'VariableDeclaration',
  'VariableDeclarator',
  'ExportNamedDeclaration',
  'ExportDefaultDeclaration',
  'BlockStatement',
  'AwaitExpression',
  'CallExpression',
  'MemberExpression',
  'ParenthesizedExpression',
  'SequenceExpression',
  'ArrayExpression',
  'ObjectExpression',
  'Property',
  'SpreadElement',
  'TemplateLiteral',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
])

const isNode = (value: unknown): value is Node => value !== null && typeof value === 'object' && typeof (value as { type?: unknown }).type === 'string'

/** Whether what `node` holds runs as soon as it does. */
const runsAtOnce = (node: Node): boolean => AT_ONCE.has(node.type) || (node.type === 'AssignmentExpression' && node.operator === '=')

/** The names a module gives the SDK's `songstress`, by the side whose API it is: `import { songstress as s } from
 * 'songstress/server'` names it `s`. An import of a type alone names none. */
function sdkNames(program: Node): Map<string, Side> {
  const names = new Map<string, Side>()
  for (const statement of program.body as Node[]) {
    const side = statement.type === 'ImportDeclaration' && statement.importKind !== 'type' ? ENTRIES[(statement.source as { value: string }).value] : undefined
    if (!side) continue
    for (const specifier of statement.specifiers as Node[]) {
      const imported = specifier.imported as { name?: string } | undefined
      if (specifier.type === 'ImportSpecifier' && specifier.importKind !== 'type' && imported?.name === 'songstress') names.set((specifier.local as { name: string }).name, side)
    }
  }
  return names
}

/** A callee as the chain of names it reads (`songstress.jobs.register`), from its first; none for any other. */
function chainOf(node: Node): string[] | undefined {
  if (node.type === 'Identifier') return [node.name as string]
  if (node.type !== 'MemberExpression' || node.computed === true || !isNode(node.property) || node.property.type !== 'Identifier') return undefined
  const head = isNode(node.object) ? chainOf(node.object) : undefined
  return head && [...head, node.property.name as string]
}

/** The permission a register of `side` needs (a hook that hears a member, a job, a route, a provider, a sign-in);
 * none for any other call. */
function permissionOf(member: string, side: Side): string | undefined {
  const hook = /^hooks\.(\w+)$/.exec(member)?.[1]
  if (hook) return Object.entries(HEARS[side]).find(([, hooks]) => hooks.includes(hook))?.[0]
  if (side === 'client') return undefined
  return SERVER_REGISTERS[member] ?? (/^providers\.\w+\.register$/.test(member) ? 'providers' : undefined)
}

/** The register `node` makes, when it is a call of one that needs a permission through the SDK's `songstress`. */
function madeBy(node: Node, names: ReadonlyMap<string, Side>): Made | undefined {
  const chain = node.type === 'CallExpression' && node.optional !== true && isNode(node.callee) ? chainOf(node.callee) : undefined
  const side = chain && names.get(chain[0] ?? '')
  if (!chain || !side) return undefined
  const member = chain.slice(1).join('.')
  const permission = permissionOf(member, side)
  return permission === undefined ? undefined : { member, permission, side, at: node.start }
}

/** Each register a module makes as it loads: the nodes from its top that run at once, walked. */
function loadRegisters(program: Node, names: ReadonlyMap<string, Side>): Made[] {
  const found: Made[] = []
  const walk = (node: Node): void => {
    const made = madeBy(node, names)
    if (made) found.push(made)
    if (!runsAtOnce(node)) return
    for (const value of Object.values(node)) for (const part of Array.isArray(value) ? value : [value]) if (isNode(part)) walk(part)
  }
  walk(program)
  return found
}

/** What each side does with such a register, after the server's words for it. */
const FATE: Readonly<Record<Side, string>> = {
  server: 'The server throws this as the entry loads, and nothing of its server side runs.',
  client: 'An app never tells it.',
}

/** A warning at each register the code makes as its entry loads, for a permission the manifest does not ask for. */
export async function registersUnasked(folder: string, manifest: object): Promise<Finding[]> {
  const asked = new Set(Object.keys((manifest as { permissions?: object }).permissions ?? {}))
  const found: Finding[] = []
  for (const file of await sourcesOf(folder, false)) {
    const text = await readFile(file, 'utf8')
    const program = parseSync(file, text).program as unknown as Node
    const names = sdkNames(program)
    if (names.size === 0) continue
    for (const { member, permission, side, at } of loadRegisters(program, names)) {
      if (asked.has(permission)) continue
      const line = text.slice(0, at).split('\n').length
      const message = `${member} needs the ${permission} permission, which songstress.json does not ask for: add "${permission}" to its permissions. ${FATE[side]}`
      found.push({ code: 'REGISTER_UNASKED', pointer: `${relative(folder, file)}:${line}`, message })
    }
  }
  return found
}
