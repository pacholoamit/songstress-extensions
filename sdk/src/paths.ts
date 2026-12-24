// A file's path inside an extension's package, as the manifest names it and
// a tree names one of its images: shared by the manifest's rules and the
// tree reader, which imports nothing else.

// Characters a file system or a web address treats specially. None has a
// place in the name of a file an extension ships.
const SPECIAL = ['\\', ':', '*', '?', '"', '<', '>', '|', '%', '#']

/** Whether `path` is a plain path from the package root: forward slashes
 * between names, no name empty or ending in a dot or a space (so no ".",
 * no "..", no leading or doubled slash), and no special character. */
export function isPlainPath(path: string): boolean {
  if (SPECIAL.some((char) => path.includes(char))) return false
  return path.split('/').every((name) => name !== '' && !name.endsWith('.') && !name.endsWith(' '))
}
