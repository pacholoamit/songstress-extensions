/** A server's sliding minute, as the mock host holds it: whether one more for `key` fits, `most` in the minute before
 * it. One that does not fit is not counted. */
export function createPace(most: number): (key: unknown) => boolean {
  const taken = new Map<unknown, number[]>()
  return (key) => {
    const now = Date.now()
    const recent = (taken.get(key) ?? []).filter((at) => now - at < 60_000)
    if (recent.length >= most) return false
    taken.set(key, [...recent, now])
    return true
  }
}
