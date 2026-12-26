import type { JsonValue } from './api/common'

// JSON Merge Patch (RFC 7396), as a stored store sends each change and the
// server merges it into what is kept (`storage.patch`, API 0.1.16): data, never
// a function, so the same patch sent twice gives the same value and two
// writers of different fields both land. Pure: none of it can throw.

type JsonObject = { [name: string]: JsonValue }

const isObject = (value: unknown): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value)

/** RFC 7396's MergePatch(target, patch): an object patch merges into an object (a field set to null is removed),
 * anything else replaces. `target` is left as it is. */
export function mergePatch(target: JsonValue | undefined, patch: JsonValue): JsonValue {
  if (!isObject(patch)) return patch
  const into: JsonObject = isObject(target) ? { ...target } : {}
  for (const [name, value] of Object.entries(patch)) {
    if (value === null) delete into[name]
    else into[name] = mergePatch(into[name], value)
  }
  return into
}

/** Whether two JSON values are the same: a key's place in an object says nothing. */
export function sameJson(a: JsonValue | undefined, b: JsonValue | undefined): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, at) => sameJson(value, b[at]))
  if (!isObject(a) || !isObject(b)) return false
  const names = Object.keys(a)
  return names.length === Object.keys(b).length && names.every((name) => Object.hasOwn(b, name) && sameJson(a[name], b[name]))
}

/** The merge patch that makes `before` into `after`: a field that went away (or holds undefined, as JSON leaves it
 * out) is null, a nested object is patched field by field, anything else is replaced. Undefined when nothing
 * changed. A value of `after` that is null cannot be kept: merged, it removes the field. */
export function diffPatch(before: JsonValue | undefined, after: JsonValue): JsonValue | undefined {
  if (!isObject(before) || !isObject(after)) return sameJson(before, after) ? undefined : after
  const patch: JsonObject = {}
  for (const name of Object.keys(before)) if (!Object.hasOwn(after, name) || after[name] === undefined) patch[name] = null
  for (const [name, value] of Object.entries(after)) {
    const changed = value === undefined ? undefined : fieldPatch(before, name, value)
    if (changed !== undefined) patch[name] = changed
  }
  return Object.keys(patch).length === 0 ? undefined : patch
}

/** One field's part of a patch: undefined when it is the same. */
function fieldPatch(before: JsonObject, name: string, value: JsonValue): JsonValue | undefined {
  if (!Object.hasOwn(before, name)) return value
  const was = before[name]
  if (sameJson(was, value)) return undefined
  return isObject(was) && isObject(value) ? (diffPatch(was, value) ?? {}) : value
}

/** What JSON keeps of a value, as `JSON.parse(JSON.stringify(value))` makes it: a field that holds undefined, a
 * function or a symbol is left out (a list's is null), a value with `toJSON` is what that answers, a number that is
 * not finite is null, a Map or a class's object only its own fields. The value itself where it is plain JSON
 * already, so a nested object nothing changed in stays the same object. Undefined when nothing is kept. Never
 * throws: a bigint, a value met again inside itself, and a `toJSON` that throws are left out. */
export function asJson(value: unknown): JsonValue | undefined {
  return plainOf(value, new Set())
}

/** `told`: what a `toJSON` answered, whose own `toJSON` is not called again (as JSON.stringify does). */
function plainOf(value: unknown, within: Set<object>, told = false): JsonValue | undefined {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'object') return undefined
  const toJson = (value as { toJSON?: unknown }).toJSON
  if (!told && typeof toJson === 'function') return plainOf(answerOf(() => toJson.call(value)), within, true)
  if (within.has(value)) return undefined
  within.add(value)
  const plain = Array.isArray(value) ? plainList(value, within) : plainFields(value, within)
  within.delete(value)
  return plain
}

/** What a call answers; undefined when it throws. */
function answerOf(call: () => unknown): unknown {
  try {
    return call()
  } catch {
    return undefined
  }
}

function plainList(list: unknown[], within: Set<object>): JsonValue {
  let same = true
  const items = list.map((item) => {
    const kept = plainOf(item, within) ?? null
    same &&= kept === item
    return kept
  })
  return same ? (list as JsonValue) : items
}

function plainFields(object: object, within: Set<object>): JsonValue {
  const proto = Object.getPrototypeOf(object)
  let same = proto === Object.prototype || proto === null
  const fields: JsonObject = {}
  for (const [name, field] of Object.entries(object)) {
    const kept = plainOf(field, within)
    same &&= kept === field
    if (kept !== undefined) fields[name] = kept
  }
  return same ? (object as JsonObject) : fields
}
