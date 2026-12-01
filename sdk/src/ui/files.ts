// The names of the extension's files (`storage.files`), as every reader and
// the server hold them: what a tree may name as `{ file }`, a sprite's
// source and an upload's folder. The server's store holds a file to the
// same rules (apps/pocketbase/internal/extensions/file_names.go), and a test
// of each side reads testdata/data/files.json and testdata/ui-v3/.

import type { StoredType } from '../api/data'

/** What a stored file is, by the ending of its name. */
export const STORED_FILE_TYPES: Readonly<Record<string, StoredType>> = Object.freeze({
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  json: 'application/json',
  txt: 'text/plain',
  csv: 'text/plain',
  m3u: 'text/plain',
  m3u8: 'text/plain',
  lrc: 'text/plain',
  xspf: 'text/plain',
})

/** The same, looked up by a name's own ending: a Map, never the object, so
 * an ending like `constructor` or `__proto__` is no type. */
const TYPE_OF_ENDING: ReadonlyMap<string, StoredType> = new Map(Object.entries(STORED_FILE_TYPES))

/** The longest name of a stored file, and the most folders it sits in. */
const MAX_NAME = 128
const MAX_FOLDERS = 3

/** One part of a name: a-z, 0-9, `.`, `_` and `-`, never starting with a
 * dot (so never `.` or `..`), at most 64. */
const PART = /^[a-z0-9_-][a-z0-9._-]{0,63}$/

const parts = (text: string, most: number): string[] | null => {
  const split = text.split('/')
  return split.length <= most && split.every((part) => PART.test(part)) ? split : null
}

/**
 * What a stored file of this name is, or null for a name the store refuses:
 * 1 to 128 characters, up to three folders, ending in one of
 * `STORED_FILE_TYPES`' endings.
 * @param name - The file's name.
 * @example
 * ```ts
 * import { storedFileType } from 'songstress/ui'
 *
 * storedFileType('pets/prince.webp') // 'image/webp'
 * storedFileType('../secret.png') // null
 * ```
 */
export function storedFileType(name: unknown): StoredType | null {
  if (typeof name !== 'string' || name.length === 0 || name.length > MAX_NAME) return null
  const split = parts(name, MAX_FOLDERS + 1)
  const last = split?.at(-1)
  const dot = last?.lastIndexOf('.') ?? -1
  if (!last || dot <= 0) return null
  return TYPE_OF_ENDING.get(last.slice(dot + 1)) ?? null
}

/**
 * The name of a stored image (PNG, JPEG or WebP), else "": what a tree may
 * name as `{ file }`.
 * @param value - Any JSON value.
 * @example
 * ```ts
 * import { imageFileName } from 'songstress/ui'
 *
 * imageFileName('pets/prince.webp') // 'pets/prince.webp'
 * imageFileName('pets/pet.json') // ''
 * ```
 */
export function imageFileName(value: unknown): string {
  return storedFileType(value)?.startsWith('image/') ? (value as string) : ''
}

/**
 * An upload's folder: up to three parts joined by `/` (a `/` at its end is
 * dropped), "" for none, null for one the store would refuse.
 * @param value - Any JSON value.
 * @example
 * ```ts
 * import { uploadFolder } from 'songstress/ui'
 *
 * uploadFolder('pets/') // 'pets'
 * uploadFolder('Pets') // null
 * ```
 */
export function uploadFolder(value: unknown): string | null {
  if (value === undefined || value === '') return ''
  if (typeof value !== 'string') return null
  const folder = value.endsWith('/') ? value.slice(0, -1) : value
  return folder.length > 0 && folder.length <= 64 && parts(folder, MAX_FOLDERS) ? folder : null
}
