// A command that is the admin's alone (SPEC.md, section 5, `commands`; API
// 0.1.18), on the mock host: run by a member the test did not name an admin,
// it is refused before its handler hears of it, as the server refuses one of
// its entry's and an app one of the client entry's
// (testdata/data/admin-commands.json).

import { SongstressError } from '../api/common'
import type { Command } from '../manifest/types.generated'

/** Refuses the command for a member who may not run it. */
export type AdminsOnly = (command: string, userId: string) => void

/** What refuses each command of the manifest's that is the admin's alone to whoever is not in `admins`. */
export function adminsOnly(contributes: object | undefined, admins: readonly string[] = []): AdminsOnly {
  const declared = (contributes as { readonly commands?: readonly Command[] } | undefined)?.commands ?? []
  return (command, userId) => {
    const own = declared.find((item) => item.id === command && item.admin === true)
    if (own === undefined || admins.includes(userId)) return
    throw new SongstressError('permission-denied', `Only an admin of this server can run “${own.title}”. In a test, createMockHost({ admins: ['${userId}'] }) makes this member one.`)
  }
}
