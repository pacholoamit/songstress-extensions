// What `songstress check` says of a part that hosts carry out only from a
// later API version than the lowest `engines.songstress` takes (since.ts,
// wider.ts).

import type { Version } from '../manifest/semver.ts'

const formatted = (version: Version) => `${version.major}.${version.minor}.${version.patch}`

/** What the author does about it. */
export const ask = (range: string, floor: Version, since: string) => `engines.songstress "${range}" takes hosts from ${formatted(floor)}: ask for "^${since}".`
