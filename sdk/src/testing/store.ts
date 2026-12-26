// An extension's store and its secrets as the mock host keeps them: in memory, one part for the extension and one for
// each member, every key with its revision, and no more than a server keeps (SPEC.md, section 9;
// testdata/data/storage-caps.json).

import type { ForUser, JsonValue, Side } from '../api/index'
import { SongstressError } from '../api/common'
import { utf8Length } from '../manifest/scan'
import { mergePatch } from '../mergePatch'
import { crossed } from './work'

const KEY_BYTES = 256
const VALUE_BYTES = 256 * 1024

interface Room {
  readonly whose: string
  readonly keys: number
  readonly bytes: number
}

/** All an extension keeps: its own part, every member's, and its secrets. */
const STORE: Room = { whose: "the extension's store", keys: 10_000, bytes: 8 * 1024 * 1024 }

/** What a member's part takes from their apps, client code's writes. (The members' parts together take half the store
 * from the apps; the one part an app's mock holds never gets there.) */
const FROM_AN_APP: Room = { whose: "a member's part, written from an app,", keys: 1_000, bytes: 1024 * 1024 }

const tooMuch = (what: string) => new SongstressError('limit-exceeded', what)

/** What a secret takes of the store: the server keeps its text sealed. */
const sealedLength = (text: string): number => 20 + Math.ceil(((utf8Length(text) + 16) * 4) / 3)

/** What is kept, every key with the bytes it takes, held to the room there is. */
function createRoom() {
  const taken = new Map<string, number>()
  const used = new Map<string, { keys: number; bytes: number }>()
  const usedBy = (part: string) => {
    const found = used.get(part) ?? { keys: 0, bytes: 0 }
    used.set(part, found)
    return found
  }
  /** Refuses what would take `room` past its caps. What adds nothing is never refused, whatever is held. */
  const hold = ({ whose, keys, bytes }: Room, held: { keys: number; bytes: number }, had: number | undefined, needs: number) => {
    if (had === undefined && held.keys >= keys) throw tooMuch(`${whose} holds ${keys} keys at most`)
    const grows = needs - (had ?? 0)
    if (grows > 0 && held.bytes + grows > bytes) throw tooMuch(`${whose} would hold ${held.bytes + grows} bytes; it holds ${bytes} at most`)
  }
  const count = (part: string, keys: number, bytes: number) => {
    for (const held of [usedBy('all'), usedBy(`of ${part}`)]) {
      held.keys += keys
      held.bytes += bytes
    }
  }
  return {
    take(part: string, row: string, bytes: number, fromAnApp: boolean): void {
      const had = taken.get(row)
      hold(STORE, usedBy('all'), had, bytes)
      if (fromAnApp) hold(FROM_AN_APP, usedBy(`of ${part}`), had, bytes)
      count(part, had === undefined ? 1 : 0, bytes - (had ?? 0))
      taken.set(row, bytes)
    },
    free(part: string, row: string): void {
      const had = taken.get(row)
      if (had === undefined || !taken.delete(row)) return
      count(part, -1, -had)
    },
  }
}

/** The version a kept value notes (`$version`): 0 for none. */
const versionIn = (value: unknown): number => {
  const noted = value !== null && typeof value === 'object' ? (value as { $version?: unknown }).$version : undefined
  return typeof noted === 'number' ? noted : 0
}

/** A value about to be kept over `kept`: a version only ever goes up, as on a host of 0.1.16. One that names none,
 * or a lower one, keeps the version kept. */
function versionKept(kept: unknown, value: unknown): unknown {
  const noted = versionIn(kept)
  const plain = value !== null && typeof value === 'object' && !Array.isArray(value)
  return noted > 0 && plain && versionIn(value) < noted ? { ...value, $version: noted } : value
}

/** What a write came to, as the server answers it. */
interface Written {
  readonly written: boolean
  readonly revision: number
  readonly value?: unknown
}

/** A write's id (API 0.1.18): the sender that made it, and its number among the sender's. */
interface WriteId {
  readonly sender: string
  readonly sequence: number
}

export const writeIdOf = (raw: unknown): WriteId | undefined => {
  const id = raw as Partial<WriteId> | null | undefined
  return typeof id?.sender === 'string' && typeof id.sequence === 'number' ? { sender: id.sender, sequence: id.sequence } : undefined
}

/** One kind of what an extension keeps: its data, or its secrets. */
function createParts(kind: string, room: ReturnType<typeof createRoom>, sizeOf: (value: unknown) => number) {
  const parts = new Map<string, Map<string, unknown>>()
  // Each key's revision, as a host of API 0.1.16 keeps it with the value.
  const revisions = new Map<string, number>()
  let last = 0
  const nameOf = (user?: ForUser): string => user?.userId ?? ''
  const rowOf = (key: string, user?: ForUser): string => `${kind} ${nameOf(user)} ${key}`
  const part = (user?: ForUser): Map<string, unknown> => {
    const found = parts.get(nameOf(user)) ?? new Map<string, unknown>()
    parts.set(nameOf(user), found)
    return found
  }
  const named = (key: string): string => {
    if (typeof key !== 'string' || key === '' || utf8Length(key) > KEY_BYTES) throw new SongstressError('invalid', `a key is 1 to ${KEY_BYTES} bytes`)
    return key
  }
  /** The bytes a value takes, refused when it is larger than one may be. */
  const sized = (value: unknown): number => {
    const bytes = utf8Length(JSON.stringify(value) ?? '')
    if (bytes > VALUE_BYTES) throw tooMuch(`a value is ${VALUE_BYTES} bytes at most; this one is ${bytes}`)
    return sizeOf(value)
  }
  const revisionOf = (key: string, user?: ForUser) => revisions.get(rowOf(key, user)) ?? 0
  const moved = (key: string, user?: ForUser) => {
    last += 1
    revisions.set(rowOf(key, user), last)
    return last
  }
  // A copy, as on a real host: what was read can be changed without changing what is kept.
  const get = (key: string, user?: ForUser): unknown => {
    const kept = part(user).get(named(key))
    return kept === undefined ? undefined : crossed(kept)
  }
  const keep = (key: string, value: unknown, user: ForUser | undefined, fromAnApp: boolean): number => {
    room.take(nameOf(user), rowOf(key, user), utf8Length(key) + sized(value), fromAnApp)
    part(user).set(key, value)
    return moved(key, user)
  }
  /** The value with its revision (storage.read). */
  const read = (key: string, user?: ForUser): { value?: unknown; revision: number } => {
    const value = get(key, user)
    return value === undefined ? { revision: 0 } : { value, revision: revisionOf(key, user) }
  }
  return {
    get,
    read,
    /** Merges a patch into what is kept (RFC 7396): the merged value with its revision. */
    patch(key: string, patch: JsonValue, user: ForUser | undefined, fromAnApp: boolean): { value?: unknown; revision: number } {
      const kept = get(key, user) as JsonValue | undefined
      const merged = versionKept(kept, mergePatch(kept, crossed(patch) as JsonValue))
      return { value: crossed(merged), revision: keep(key, merged, user, fromAnApp) }
    },
    /** Keeps a value, on the condition given (`ifRevision`): what the write came to. */
    set(key: string, value: unknown, user: (ForUser & { ifRevision?: number }) | undefined, fromAnApp: boolean): Written {
      const next = crossed(value)
      const { value: kept, revision: at } = read(key, user)
      sized(next)
      if (user?.ifRevision !== undefined && user.ifRevision !== at) return { written: false, revision: at, ...(kept === undefined ? {} : { value: kept }) }
      return { written: true, revision: keep(key, versionKept(kept, next), user, fromAnApp) }
    },
    delete(key: string, user?: ForUser): number {
      part(user).delete(named(key))
      room.free(nameOf(user), rowOf(key, user))
      return moved(key, user)
    },
    keys: (prefix = '', user?: ForUser): string[] => [...part(user).keys()].filter((key) => key.startsWith(prefix)).sort(),
  }
}

/** What the extension keeps: its data, as its server code and its apps write it, and its secrets, under one quota. */
export function createStores(side: Side) {
  const room = createRoom()
  const data = createParts('data', room, (value) => utf8Length(JSON.stringify(value)))
  const secrets = createParts('secret', room, (value) => sealedLength(value as string))
  const fromAnApp = side === 'client'
  // The newest write of each sender applied to a key, as a server of API 0.1.18 remembers it (its delete too).
  const sent = new Map<string, number>()
  const sentAt = (key: string, user: ForUser | undefined, id: WriteId) => `${user?.userId ?? ''} ${key} ${id.sender}`
  return {
    ...data,
    /** The answer to a write applied before (sent again with its id): the key as it is now, nothing written; undefined
     * for a write not seen, or one with no id. One numbered below its sender's newest is no resend, as a sender sends
     * only its newest again: refused, as a server refuses it. */
    again(key: string, user: ForUser | undefined, id: WriteId | undefined): { written: true; revision: number; value?: unknown; repeated: true } | undefined {
      const newest = (id && sent.get(sentAt(key, user, id))) ?? 0
      if (!id || newest < id.sequence) return undefined
      if (newest > id.sequence) throw new SongstressError('failed', "The server applied a later write of this one's sender, so this one was not applied: send it under a new sender.")
      return { written: true, ...data.read(key, user), repeated: true }
    },
    /** Remembers a write with an id, applied. */
    noteSent(key: string, user: ForUser | undefined, id: WriteId | undefined): void {
      if (id) sent.set(sentAt(key, user, id), id.sequence)
    },
    /** The code's own writes. */
    patch: (key: string, patch: JsonValue, user?: ForUser) => data.patch(key, patch, user, fromAnApp),
    set: (key: string, value: unknown, user?: ForUser & { ifRevision?: number }) => data.set(key, value, user, fromAnApp),
    /** A write of the extension's server code, or of another app of the member's. */
    setElsewhere: (key: string, value: unknown) => data.set(key, value, undefined, false).revision,
    /** A secret's write or delete answers nothing. */
    secrets: {
      get: secrets.get,
      delete: (key: string, user?: ForUser): void => void secrets.delete(key, user),
      set(key: string, value: unknown, user?: ForUser): void {
        if (typeof value !== 'string') throw new SongstressError('invalid', 'a secret is text')
        secrets.set(key, value, user, false)
      },
    },
  }
}
