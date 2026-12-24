import { songstress, type User } from 'songstress/server'
import { drawGuideInOlderApps } from '../../kit/guide/drawn'

/** What the member's last read left: the members, the one asked for by id, or a refusal. */
export interface Read {
  members?: User[]
  asked?: string
  refused?: 'users.read'
}

const KEY = 'lesson/users'

// #region example
// users.read: every member's id and the name they show, nothing more.
// What is read is kept for the member who asked, and shown to them alone.
export async function readUsers(id: string | undefined, userId: string) {
  const user = { userId }
  if (id === undefined) {
    const members = await songstress.users.list()
    await songstress.storage.set(KEY, { members }, user)
    return
  }
  // One member by their id: null once they left the server.
  const one = await songstress.users.get(id)
  const asked = one ? one.name : 'No member has that id now'
  await songstress.storage.patch(KEY, { asked }, user)
}

// A member joining, changing their name or leaving, and a Jam starting,
// changing or ending, are told to server code (users.read), in the
// Server hooks lesson:
//   songstress.hooks.onUserChange(async (user, event) => { ... })
//   songstress.hooks.onJamChange(async (jam, event) => { ... })
// #endregion

songstress.commands.register<{ id?: string } | undefined>('users-read', async (input, context) => {
  const { userId } = context
  try {
    await readUsers(input?.id, userId)
  } catch (error) {
    if ((error as { code?: string }).code !== 'permission-denied') throw error
    await songstress.storage.set(KEY, { refused: 'users.read' }, { userId })
  }
  await drawGuideInOlderApps(context)
})
