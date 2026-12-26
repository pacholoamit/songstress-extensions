// What code reads where there is nothing to read, on the API versions a test
// plays (testdata/data/missing-reads.json). Nothing is `undefined`, as the
// types say, and a null that was kept is a null: what the mock host answers.
// A server before API 0.1.18 sent a null for both, which its own code read as
// a null, and which an app could not tell apart.

import type { Side } from '../api/index'
import type { MockHostOptions } from './host'
import { comesBefore } from './ranges'

/** The first API that tells nothing from a null. */
const TELLS_THEM_APART = '0.1.18'

/** The reads whose nothing is a null, as they are typed. */
const NULL_FOR_NOTHING: ReadonlySet<string> = new Set(['library.getLyrics', 'listening.now', 'storage.files.read'])

/** What an app before it read as undefined, a null kept or nothing; the nothing of its other calls was a null. */
const READ_AS_UNDEFINED: ReadonlySet<string> = new Set(['storage.get', 'settings.get'])

/** How the code of a side reads what `member` answered, on the versions a test plays. */
export function readsAs(side: Side, versions: MockHostOptions['versions']): (member: string, value: unknown) => unknown {
  const older = { app: comesBefore(versions?.app, TELLS_THEM_APART), server: comesBefore(versions?.server, TELLS_THEM_APART) }
  if (side === 'server') return (_member, value) => (older.server ? (value ?? null) : value)
  if (older.app) return (member, value) => (READ_AS_UNDEFINED.has(member) ? (value ?? undefined) : (value ?? null))
  return (member, value) => (older.server && value === null && !NULL_FOR_NOTHING.has(member) ? undefined : value)
}
