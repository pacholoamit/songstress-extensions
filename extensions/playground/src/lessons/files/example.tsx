// #region example
import { type Action, songstress } from 'songstress/client'
import {
  imageFileName, STORED_FILE_TYPES, storedFileType, uploadFolder,
} from 'songstress/ui'

export const FOLDER = 'playground/files'

// The app asks for a picture of the device, keeps it in your part of the
// extension's files, then runs the command with its name: your code never
// holds the bytes.
export const addPicture: Action = { type: 'upload', title: 'A picture',
  accept: ['image'], folder: FOLDER, command: 'files-added' }

// Client code reads and changes your own part. A picture is drawn by its
// name, { file }, and shown to you alone.
export const pictures = async () =>
  (await songstress.storage.files.list(`${FOLDER}/`))
    .filter((file) => file.type.startsWith('image/'))
export const forget = (name: string) =>
  songstress.storage.files.delete(name)

// A file is what its name says: .txt is text, .json JSON, .png an image.
export async function writeNote(text: string) {
  const name = `${FOLDER}/note.txt`
  await songstress.storage.files.write(name, { text })
  const read = await songstress.storage.files.read(name)
  return read && 'text' in read ? read.text : null
}

// How the store reads a name, and a folder, before it keeps a file.
export const NAMES = Object.keys(STORED_FILE_TYPES)
export const checks = (name: string) => [
  `Its type: ${storedFileType(name) ?? 'none, the store refuses it'}`,
  `As an image: ${imageFileName(name) || 'no, it is no image'}`,
  `As a folder: ${uploadFolder(name) ?? 'no, the store refuses it'}`,
]
// #endregion
