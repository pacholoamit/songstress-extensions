// Where an extension runs, by its engines.songstress (SPEC.md, section 14), on
// the mock host. A server out of the range runs nothing of the extension, and
// from API 0.1.18 a server hands its client entry to no app out of it
// (testdata/data/api-ranges.json). What a test would play there never happens,
// so no mock host is made, and the error says which of the two is out.

import { compareVersions, parseRange, parseVersion, satisfiesRange } from '../manifest/semver'
import { API_VERSION } from '../version'
import type { MockHostOptions } from './host'

/** The first API of a server that looks at the app's. */
const LOOKS_AT_THE_APP = '0.1.18'

/** Whether an app or a server a test plays is of an API before `first`; never one it does not name. */
export function comesBefore(version: string | undefined, first: string): boolean {
  const [played, api] = [parseVersion(version ?? ''), parseVersion(first)]
  return played !== null && api !== null && compareVersions(played, api) < 0
}

/** Throws when the extension would not run on the server a test plays, or its client entry in the app. Nothing
 * where the manifest names no range, or what is given is no version. */
export function holdRange({ side = 'server', manifest, versions }: MockHostOptions): void {
  const engines = manifest?.engines?.songstress
  const range = engines === undefined ? null : parseRange(engines)
  if (range === null) return
  const leavesOut = (text: string): boolean => {
    const version = parseVersion(text)
    return version !== null && !satisfiesRange(version, range)
  }
  const { server = API_VERSION, app = API_VERSION } = versions ?? {}
  if (leavesOut(server)) {
    throw new Error(`Songstress would run nothing of this extension: its engines.songstress is "${engines}", and this test's server speaks API ${server}.`)
  }
  if (side === 'client' && !comesBefore(server, LOOKS_AT_THE_APP) && leavesOut(app)) {
    throw new Error(
      `Songstress would not hand this app the client entry: its engines.songstress is "${engines}", and this test's app speaks API ${app}. A server from before API ${LOOKS_AT_THE_APP} hands it to any app: give versions.server one to test that.`,
    )
  }
}
