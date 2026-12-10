// Two guards Playground's server code shares.
//
// whereGranted: in Songstress's sandbox a register the admin did not grant
// (providers, jobs, routes, a hook's permission) throws at once, in the call,
// and the server entry is one script: a throw at its top level fails the
// whole load, so no lesson's server code runs and the extension shows as
// failed. A guarded register is left out instead, and its permission is kept,
// so a lesson's page can say the admin has not allowed it (the command
// grants-refused, kit/refused.ts; Needs on the page).
//
// isOwnKey: a name a page sent picks only a table's own entry, never one every
// object inherits (`constructor`, `__proto__`, `toString`).

import type { PermissionName } from 'songstress/server'

const refused = new Set<PermissionName>()

/** Runs a register, unless the admin did not grant `permission`: then it is left out, and kept as refused. */
export function whereGranted(permission: PermissionName, register: () => unknown): void {
  try {
    register()
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code !== 'permission-denied') throw error
    refused.add(permission)
  }
}

/** The permissions a guarded register of this instance was refused for, in the order met. */
export const refusedHere = (): PermissionName[] => [...refused]

/** Whether `key` names one of the table's own entries. */
export const isOwnKey = <Table extends object>(table: Table, key: PropertyKey): key is keyof Table => Object.hasOwn(table, key)
