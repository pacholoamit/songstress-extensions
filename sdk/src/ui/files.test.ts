import { describe, expect, it } from 'vitest'
import { imageFileName, storedFileType } from './files'

// testdata/data/files.json holds every reader to the names the store takes;
// these are the endings an object's own lookup would answer by inheritance.
describe('the names of an extension’s files', () => {
  it.each(['a.constructor', 'pets/a.constructor', 'a.__proto__', 'pets/a.__proto__'])('knows no type for %s', (name) => {
    expect(storedFileType(name)).toBeNull()
    expect(imageFileName(name)).toBe('')
  })
})
