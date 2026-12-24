// What an upload kept, read as one Codex pet: its sheet, held to the
// format's type and size, and its pet.json. Pure, so a test reads it as is.

import type { StoredFile } from 'songstress'
import { SHEET } from './format'

export const MAX_NAME = 40

const KINDS: Record<string, string> = { 'image/png': 'a PNG image', 'image/jpeg': 'a JPEG image' }

/** The file's own name, out of its folder. */
function baseName(file: StoredFile): string {
  return file.name.slice(file.name.lastIndexOf('/') + 1)
}

/** What was uploaded, read as one pet: its sheet and its pet.json, or why it is not one. */
export function judge(files: readonly StoredFile[]): { sheet: StoredFile; about?: StoredFile } | { refusal: string } {
  const images = files.filter((file) => file.type.startsWith('image/'))
  const about = files.find((file) => file.type === 'application/json')
  if (images.length === 0) {
    return { refusal: 'No spritesheet came with it. Choose the pet’s spritesheet.webp, with its pet.json beside it if you have one.' }
  }
  if (images.length > 1) return { refusal: 'That is more than one picture. Add one pet at a time: one spritesheet.webp, with its pet.json.' }
  const [sheet] = images
  if (sheet.type !== 'image/webp') {
    return { refusal: `${baseName(sheet)} is ${KINDS[sheet.type] ?? 'not a WebP image'}. A Codex pet’s spritesheet is a WebP image.` }
  }
  if (sheet.width !== SHEET.width || sheet.height !== SHEET.height) {
    const measured = sheet.width && sheet.height ? `${sheet.width} x ${sheet.height} pixels` : 'a size Songstress could not read'
    return {
      refusal: `${baseName(sheet)} is ${measured}. A Codex pet’s spritesheet is ${SHEET.width} x ${SHEET.height} pixels: 8 columns by 9 rows of 192 x 208.`,
    }
  }
  return about ? { sheet, about } : { sheet }
}

/** A name as a pet is shown by: one line, at most 40 characters; null when nothing is left. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const name = value.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim()
  return name === '' ? null : name
}
