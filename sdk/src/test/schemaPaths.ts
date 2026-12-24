// Every path a manifest can take, read from the manifest's schema in the form
// `songstress check` reads a manifest in (src/cli/since.ts): each key as it is
// written, `*` for an array's items or a map's values, and `=value` after a
// string's path for each value an enum or a const names. since.json dates
// each one.

import type { SchemaNode } from '../manifest/json'

type Defs = Readonly<Record<string, SchemaNode>>

const ALTERNATIVES = ['allOf', 'anyOf', 'oneOf'] as const
const CONDITIONS = ['if', 'then', 'else'] as const

/** The schemas a node holds in place: its alternatives and its conditions' halves. */
function inPlace(node: SchemaNode): SchemaNode[] {
  const listed = ALTERNATIVES.flatMap((part) => (Array.isArray(node[part]) ? (node[part] as SchemaNode[]) : []))
  const halves = CONDITIONS.flatMap((part) => (node[part] && typeof node[part] === 'object' ? [node[part] as SchemaNode] : []))
  return [...listed, ...halves]
}

/** The strings a node names as its values. */
function valuesOf(node: SchemaNode): string[] {
  const listed = Array.isArray(node.enum) ? node.enum : node.const === undefined ? [] : [node.const]
  return listed.filter((value): value is string => typeof value === 'string')
}

/** The schemas one level below a node, each with the key it is under. */
function below(node: SchemaNode): [key: string, node: SchemaNode][] {
  const properties = Object.entries((node.properties ?? {}) as Record<string, SchemaNode>)
  const maps = [node.items, node.additionalProperties, ...Object.values((node.patternProperties ?? {}) as Record<string, SchemaNode>)]
  return [...properties, ...maps.filter((map): map is SchemaNode => Boolean(map) && typeof map === 'object').map((map) => ['*', map] as [string, SchemaNode])]
}

/** Every path the schema lets a manifest take, sorted. */
export function schemaPaths(schema: SchemaNode): string[] {
  const defs = (schema.$defs ?? {}) as Defs
  const found = new Set<string>()
  const walked = new Set<string>()
  const walk = (node: SchemaNode | undefined, at: string): void => {
    if (!node) return
    if (typeof node.$ref === 'string') {
      const name = node.$ref.replace('#/$defs/', '')
      if (walked.has(`${name}@${at}`)) return
      walked.add(`${name}@${at}`)
      return walk(defs[name], at)
    }
    for (const part of inPlace(node)) walk(part, at)
    if (at) for (const value of valuesOf(node)) found.add(`${at}=${value}`)
    for (const [key, next] of below(node)) {
      if (key !== '*') found.add(`${at}/${key}`)
      walk(next, `${at}/${key}`)
    }
  }
  walk(schema, '')
  return [...found].sort()
}
