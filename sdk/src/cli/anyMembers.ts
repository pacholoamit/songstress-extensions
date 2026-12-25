// What `songstress check` notes of a command any member may run (SPEC.md,
// section 5, `commands`; API 0.1.18). A button of the settings page alone, of
// an extension whose settings or sign-in are the server's, is most often meant
// for its admin ("Test the connection"), and every member who has the
// extension can run it. No fault, as it may be meant: `admin`, either way,
// says which.

import { onSettingsPageAlone } from '../manifest/places.ts'
import type { Command, Setting, SignIn } from '../manifest/types.generated.ts'
import type { Finding } from './check.ts'

interface Contributes {
  readonly commands?: readonly Command[]
  readonly settings?: readonly Setting[]
  readonly signIn?: SignIn
}

/** Each command of a valid manifest that reads as the admin's and doesn't say whose it is. */
export function anyMembers(manifest: object): Finding[] {
  const { contributes = {} } = manifest as { contributes?: Contributes }
  const { commands = [], settings = [], signIn } = contributes
  if (signIn?.scope !== 'server' && !settings.some((setting) => setting.scope === 'server')) return []
  return commands.flatMap(({ id, admin }, at) => {
    if (admin !== undefined || !onSettingsPageAlone(contributes, id)) return []
    const message = `any member who has the extension can run ${id}, not only an admin. Add "admin": true to keep it the admin's, or "admin": false when it is anyone's.`
    return [{ code: 'COMMAND_ANY_MEMBER', pointer: `/contributes/commands/${at}`, message }]
  })
}
