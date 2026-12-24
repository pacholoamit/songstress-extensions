// An extension's files as the mock host keeps them (storage.files, API
// 0.1.14): each member's part and the extension's own, held to the server's
// rules (the names' of songstress/ui, testdata/data/files.json; 16 MiB and
// 100 files a part; 512 KiB written from code, 1 MiB read; a file what its
// name says), and the upload an app makes of the files a person picked,
// which keeps them in that person's part and runs the action's command.

import type { FileContent, ForUser, StoredFile, StoredType } from '../api/index'
import { SongstressError } from '../api/common'
import { base64Bytes, byteText, utf8Text } from '../helpers/bytes'
import { storedFileType, uploadFolder } from '../ui/files'

/** A file as a test hands the mock's upload: its own name, as the person's device has it, and its bytes or text. */
export interface MockUpload {
  /** Its own name: `My Pet.png`. */
  name: string
  /** Its bytes, or its text. */
  data: Uint8Array | string
}

/** What one part holds, and the most one file of an upload holds. */
const PART_BYTES = 16 << 20
const PART_FILES = 100
const CODE_WRITE = 512 << 10
const CODE_READ = 1 << 20
const UPLOAD_BYTES = 8 << 20
const UPLOAD_FILES = 4
/** The most writes and deletes from code a minute in one part, as the server holds them. */
const WRITES_PER_MINUTE = 60

interface Kept {
  file: StoredFile
  data: Uint8Array
}

const invalid = (message: string) => new SongstressError('invalid', message)
const encode = (text: string): Uint8Array => new (globalThis as unknown as { TextEncoder: new () => { encode(text: string): Uint8Array } }).TextEncoder().encode(text)

// The mock runs in Node, which has btoa: the sandbox's own code has no need of it.
const base64Of = (bytes: Uint8Array): string => (globalThis as unknown as { btoa(text: string): string }).btoa(byteText(bytes))

const starts = (bytes: Uint8Array, ...head: number[]) => head.every((byte, i) => bytes[i] === byte)
const isWebP = (b: Uint8Array) => starts(b, 0x52, 0x49, 0x46, 0x46) && starts(b.subarray(8), 0x57, 0x45, 0x42, 0x50)
const MAGIC: Record<string, (bytes: Uint8Array) => boolean> = {
  'image/png': (b) => starts(b, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
  'image/jpeg': (b) => starts(b, 0xff, 0xd8, 0xff),
  'image/webp': isWebP,
}

/** A PNG's size, from its header; a JPEG's and a WebP's the mock does not read. */
function sizeOf(type: StoredType, bytes: Uint8Array): { width?: number; height?: number } {
  if (type !== 'image/png' || bytes.length < 24) return {}
  const at = (i: number) => ((bytes[i]! << 24) | (bytes[i + 1]! << 16) | (bytes[i + 2]! << 8) | bytes[i + 3]!) >>> 0
  return { width: at(16), height: at(20) }
}

/** data held to what name says it is, as the server holds a file. */
function checked(name: string, data: Uint8Array): { type: StoredType; width?: number; height?: number } {
  const type = storedFileType(name)
  if (!type) throw invalid(`"${name}" is no name of a stored file: 1 to 128 of a-z, 0-9, . _ - and /, ending as what it is`)
  if (type.startsWith('image/')) {
    if (!MAGIC[type]?.(data)) throw invalid(`${name} is not the image its name says`)
    const size = sizeOf(type, data)
    if ((size.width ?? 0) > 4096 || (size.height ?? 0) > 4096) throw invalid(`${name} is larger than 4096 pixels a side`)
    return { type, ...size }
  }
  const text = utf8Text(data)
  if (text.includes(String.fromCharCode(0)) || text.includes(String.fromCharCode(0xfffd))) throw invalid(`${name} is not text`)
  if (type === 'application/json') {
    try {
      JSON.parse(text)
    } catch {
      throw invalid(`${name} is not JSON`)
    }
  }
  return { type }
}

/** A picked file's own name as the store keeps it, in folder (the server's uploadName). */
export function uploadedName(folder: string, picked: string): string {
  let base = picked.slice(Math.max(picked.lastIndexOf('/'), picked.lastIndexOf('\\')) + 1).toLowerCase()
  const at = base.lastIndexOf('.')
  const ending = at >= 0 ? base.slice(at).replace(/[^a-z0-9._-]+/g, '-') : ''
  // A stem with nothing of a-z, 0-9 left is "file", as the server names it.
  let stem = (at >= 0 ? base.slice(0, at) : base).replace(/[^a-z0-9._-]+/g, '-').replace(/^[.-]+/, '')
  if (stem.replace(/[-._]/g, '') === '') stem = 'file'
  base = stem + ending
  // A long name keeps its ending, cut to a part's 64 and to what the folder leaves of a stored name's 128.
  const most = folder ? Math.min(64, 128 - folder.length - 1) : 64
  const dot = base.lastIndexOf('.')
  if (base.length > most && dot > 0 && base.length - dot < most) base = base.slice(0, most - (base.length - dot)) + base.slice(dot)
  return folder ? `${folder}/${base}` : base
}

/** The mock's file store: its answers, an upload, and what a test reads of it. */
export function createFiles(member: () => string) {
  const parts = new Map<string, Map<string, Kept>>()
  const writes = new Map<Map<string, Kept>, number[]>()
  // Code's writes and deletes of one part, sixty a minute (the minute before each).
  const paced = (part: Map<string, Kept>) => {
    const now = Date.now()
    const recent = (writes.get(part) ?? []).filter((at) => now - at < 60_000)
    if (recent.length >= WRITES_PER_MINUTE) throw new SongstressError('limit-exceeded', `at most ${WRITES_PER_MINUTE} files written or deleted a minute in one part`)
    writes.set(part, [...recent, now])
  }
  const partOf = (user?: Partial<ForUser>, own = false) => {
    const key = own ? '' : (user?.userId ?? member())
    if (!parts.has(key)) parts.set(key, new Map())
    return parts.get(key) as Map<string, Kept>
  }
  const keep = (part: Map<string, Kept>, name: string, data: Uint8Array): StoredFile => {
    const { type, width, height } = checked(name, data)
    const used = [...part.entries()].filter(([held]) => held !== name)
    if (used.length + 1 > PART_FILES) throw new SongstressError('limit-exceeded', `a part holds ${PART_FILES} files at most`)
    if (used.reduce((total, [, kept]) => total + kept.data.length, 0) + data.length > PART_BYTES) {
      throw new SongstressError('limit-exceeded', 'a part holds 16 MiB at most')
    }
    const file: StoredFile = { name, type, size: data.length, sha256: `mock-${name}-${data.length}`, updatedAt: new Date().toISOString() }
    if (width !== undefined) Object.assign(file, { width, height })
    part.set(name, { file, data })
    return file
  }
  // On the server a part is asked for as a surface's state is: { userId } a
  // member's, { everyone: true } the extension's own, anything else invalid.
  // In an app it is the member's, and the call names no part.
  const serverPart = (who: unknown, side: 'server' | 'client') => {
    if (side === 'client') {
      if (who !== undefined && who !== null) throw invalid('client code is the signed-in member\'s own: it names no member')
      return partOf(undefined)
    }
    const asked = (who ?? {}) as Record<string, unknown>
    const keys = Object.keys(asked)
    if (keys.length === 1 && asked.everyone === true) return partOf(undefined, true)
    if (keys.length === 1 && typeof asked.userId === 'string' && asked.userId !== '') return partOf(asked as unknown as ForUser)
    throw invalid('a files call names a member as { userId }, or every member as { everyone: true }')
  }

  const answersFor = (side: 'server' | 'client'): Record<string, (...args: never[]) => unknown> => ({
    'storage.files.list': (prefix = '', user?: ForUser) =>
      [...serverPart(user, side).values()].map((kept) => kept.file).filter((file) => file.name.startsWith(prefix)).sort((a, b) => a.name.localeCompare(b.name)),
    'storage.files.read': (name: string, user?: ForUser): (StoredFile & FileContent) | null => {
      const kept = serverPart(user, side).get(name)
      if (!kept) return null
      if (kept.data.length > CODE_READ) throw new SongstressError('limit-exceeded', 'the file is larger than 1 MiB')
      return kept.file.type.startsWith('image/') ? { ...kept.file, base64: base64Of(kept.data) } : { ...kept.file, text: utf8Text(kept.data) }
    },
    'storage.files.write': (name: string, content: FileContent, user?: ForUser) => {
      if (typeof content !== 'object' || content === null || ('text' in content) === ('base64' in content)) throw invalid('the content is { text } or { base64 }')
      const data = 'text' in content ? encode(content.text) : base64Bytes(content.base64)
      if (data.length > CODE_WRITE) throw new SongstressError('limit-exceeded', 'a file written from code holds 512 KiB at most')
      const part = serverPart(user, side)
      paced(part)
      return keep(part, name, data)
    },
    'storage.files.delete': (name: string, user?: ForUser) => {
      const part = serverPart(user, side)
      paced(part)
      part.delete(name)
    },
  })

  /** An upload of the person's (`userId`, else the test's own member) into
   * their part: every file kept, or, when one is refused, none. */
  const upload = (files: readonly MockUpload[], folder = '', userId?: string): StoredFile[] => {
    const kept = uploadFolder(folder)
    if (kept === null) throw invalid(`"${folder}" is no folder the store takes`)
    if (files.length === 0 || files.length > UPLOAD_FILES) throw invalid(`an upload is 1 to ${UPLOAD_FILES} files`)
    const part = partOf(userId === undefined ? undefined : { userId })
    const trial = new Map(part)
    const stored = files.map((file) => {
      const data = typeof file.data === 'string' ? encode(file.data) : file.data
      if (data.length > UPLOAD_BYTES) throw new SongstressError('limit-exceeded', 'a file of an upload holds 8 MiB at most')
      return keep(trial, uploadedName(kept, file.name), data)
    })
    for (const [name, file] of trial) part.set(name, file)
    return stored
  }
  return {
    answersFor,
    upload,
    list: (userId?: string): StoredFile[] => [...partOf(userId === undefined ? undefined : { userId }, userId === '').values()].map((kept) => kept.file),
  }
}
