import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import packageJson from '../package.json'
import { API_PERMISSIONS } from './host'
import { HOOK_PERMISSIONS } from './manifest/rules/permissions'
import { CLIENT_HOOKS, MANIFEST_SCHEMA, PERMISSIONS, SERVER_HOOKS } from './manifest/schema'

// The Agent Skill the package carries (skill/): a Claude Code plugin whose
// version is this package's, holding one skill within the limits an agent
// loads a skill by. Its words on the format point at SPEC.md and the docs,
// which are versioned with the SDK; this test holds what can drift.

const ROOT = fileURLToPath(new URL('../skill/', import.meta.url))
const SKILL = join(ROOT, 'skills/songstress-extensions')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')
const json = (path: string) => JSON.parse(read(path)) as Record<string, unknown>

/** The skill's Markdown files, by their paths. */
const markdown = readdirSync(SKILL, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.md'))
  .map((path) => join(SKILL, path))

describe('the skill the package carries', () => {
  it('is versioned with the package, as a plugin and in its marketplace of one', () => {
    const plugin = json('.claude-plugin/plugin.json')
    expect(plugin).toMatchObject({ name: 'songstress', version: packageJson.version, license: packageJson.license })
    expect(json('.claude-plugin/marketplace.json').plugins).toEqual([
      expect.objectContaining({ name: plugin.name, source: './', version: packageJson.version }),
    ])
  })

  it('is named after its folder and described within what an agent loads', () => {
    const text = readFileSync(join(SKILL, 'SKILL.md'), 'utf8')
    const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? ''
    const field = (key: string) => new RegExp(`^${key}: (.*)$`, 'm').exec(front)?.[1] ?? ''
    expect(front.split('\n').map((line) => line.split(':')[0])).toEqual(['name', 'description'])
    expect(field('name')).toBe('songstress-extensions')
    expect(field('name')).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    expect(field('description').length).toBeGreaterThan(100)
    expect(field('description').length).toBeLessThanOrEqual(1024)
    expect(field('description')).not.toMatch(/[<>]/)
    // The body is read whole each time the skill is used: the detail lives in references/.
    expect(text.split('\n').length).toBeLessThanOrEqual(500)
  })

  it('links only to files it has', () => {
    const broken = markdown.flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)]
        .map((match) => match[1] ?? '')
        .filter((link) => !/^[a-z]+:/.test(link))
        .filter((link) => !existsSync(join(dirname(file), link)))
        .map((link) => `${file}: ${link}`),
    )
    expect(broken).toEqual([])
  })
})

/** Every name the skill's code spans and code blocks hold, each dotted path whole and in its runs of parts
 * (`songstress.ui.notify` names `songstress`, `ui`, `ui.notify` and the rest). */
function namedInSkill(): Set<string> {
  const text = markdown.map((file) => readFileSync(file, 'utf8')).join('\n')
  const code = [...text.matchAll(/```[\s\S]*?```|`[^`\n]+`/g)].map((match) => match[0])
  const names = new Set<string>()
  for (const span of code) {
    for (const [path] of span.matchAll(/[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*/g)) {
      const parts = path.split('.')
      for (let from = 0; from < parts.length; from++) for (let to = from + 1; to <= parts.length; to++) names.add(parts.slice(from, to).join('.'))
    }
  }
  return names
}

/** The keys a manifest's `contributes` takes, as the schema has them. */
function contributesKeys(): string[] {
  const defs = MANIFEST_SCHEMA.$defs as Record<string, { properties?: Record<string, unknown> }>
  const ref = (MANIFEST_SCHEMA.properties as Record<string, { $ref?: string }>).contributes?.$ref ?? ''
  return Object.keys(defs[ref.replace('#/$defs/', '')]?.properties ?? {})
}

describe('what the skill names', () => {
  // A later version adds to the API in the same commit as to the skill: an agent that reads the skill learns
  // every part of the API there is. references/api.md is the index each new name goes in.
  it.each([
    ['contributes key', contributesKeys()],
    ['permission', [...PERMISSIONS]],
    ['hook', [...new Set([...SERVER_HOOKS, ...CLIENT_HOOKS])]],
    ['API namespace', [...new Set(Object.values(API_PERMISSIONS).flatMap((table) => Object.keys(table).map((member) => member.split('.')[0] ?? '')))]],
  ])('every %s the SDK has', (_kind, names) => {
    expect(names.length).toBeGreaterThan(0)
    const named = namedInSkill()
    expect(names.filter((name) => !named.has(name)), 'name each in the skill (references/api.md), in code').toEqual([])
  })
})

describe('what the skill says of each hook', () => {
  // An agent picks the entry and the permission from this table: each row says them as the SDK delivers the hook.
  it('names its side and its permission as the SDK has them', () => {
    const rows = [...read('skills/songstress-extensions/references/api.md').matchAll(/^\| `(on\w+)` \| (server|client|both) \| `?([\w.]+)`? \|/gm)]
    const said = Object.fromEntries(rows.map(([, hook, side, permission]) => [hook, `${side} ${permission}`]))
    const server: Record<string, string | null> = HOOK_PERMISSIONS.server
    const client: Record<string, string | null> = HOOK_PERMISSIONS.client
    const sdk = Object.fromEntries(
      [...new Set([...SERVER_HOOKS, ...CLIENT_HOOKS])].map((hook) => {
        const side = hook in server && hook in client ? 'both' : hook in server ? 'server' : 'client'
        return [hook, `${side} ${server[hook] ?? client[hook] ?? 'none'}`]
      }),
    )
    expect(said).toEqual(sdk)
  })
})


describe('what the skill says of state', () => {
  // An agent with only the skill writes the stored-store version of shared state, never the message version (the
  // owner, 12-01: a pet that stayed Prince because a message carried the choice).
  it('says which store to reach for, the recipe for a page and an overlay sharing one, and the message anti-pattern by name', () => {
    const skill = read('skills/songstress-extensions/SKILL.md')
    const state = skill.slice(skill.indexOf('## State: which to reach for'), skill.indexOf('## Rules that trip people'))
    expect(state.length).toBeGreaterThan(0)
    for (const name of ['useState', 'createStore', 'createStoredStore', 'useStored', 'useStore', 'useHydrated', 'host.setStored']) expect(state).toContain(name)
    expect(state).toMatch(/songstress\.ui\.pages\.register[\s\S]*songstress\.ui\.overlays\.register/)
    expect(state).not.toMatch(/hooks\.onMessage\(/)
    expect(state).toContain('**Anti-pattern: posting a message to carry state.**')
  })
})
