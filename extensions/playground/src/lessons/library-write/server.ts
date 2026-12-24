import { type ForUser, songstress } from 'songstress/server'
import { isOwnKey } from '../../kit/guards'

/** A song of the practice playlist, in its order. */
export interface Placed {
  id: string
  title: string
}

/** The practice playlist as the lesson knows it: its id while it is there, and its songs in order. */
export interface Practice {
  id?: string
  songs: Placed[]
}

/** What the member's writes left: the playlist, which writes answered, and what the last one did, in words. */
export interface Written extends Practice {
  done: Step[]
  said: string
  refused?: 'library.write'
}

export type Step = 'make' | 'add' | 'move' | 'describe' | 'remove' | 'delete'

type Write = (practice: Required<Practice>, user: ForUser) => Promise<Practice & { said: string }>

// #region example
// Each write is in a member's name: library.write, their own yes, and only
// their own playlists. This lesson changes one: the playlist it makes.
const NAME = 'Playground practice'
const { library } = songstress

export const make = async (user: ForUser) => {
  const made = await library.createPlaylist(NAME, [], user)
  return { id: made.playlist.id, songs: [], said: `Made “${NAME}”` }
}

export const WRITES: Record<Exclude<Step, 'make'>, Write> = {
  add: async ({ id, songs }, user) => {
    const { items } = await library.listSongs({ limit: 2 })
    const edit = await library.addToPlaylist(id, items.map((s) => s.id), user)
    const added = items.map(({ id, title }) => ({ id, title }))
    const said = edit.songs === 1 ? 'Added a song' : `Added ${edit.songs} songs`
    return { id, songs: [...songs, ...added], said }
  },
  // A move names the song at `from`: one changed meanwhile is refused.
  move: async ({ id, songs }, user) => {
    const last = songs.at(-1)
    if (!last) return { id, songs, said: 'Add songs first' }
    await library.movePlaylistSong(id,
      { from: songs.length - 1, to: 0, songId: last.id }, user)
    return { id, songs: [last, ...songs.slice(0, -1)],
      said: `Moved “${last.title}” to the top` }
  },
  describe: async ({ id, songs }, user) => {
    await library.updatePlaylist(id, { description:
      'Made by Playground’s In your name lesson.' }, user)
    return { id, songs, said: 'Said where it came from' }
  },
  remove: async ({ id, songs }, user) => {
    const [top, ...rest] = songs
    if (!top) return { id, songs, said: 'It holds no song' }
    await library.removeFromPlaylist(id, [top.id], user)
    return { id, songs: rest, said: `Took “${top.title}” out` }
  },
  // Its songs stay in the library: only the playlist goes.
  delete: async ({ id }, user) => {
    await library.deletePlaylist(id, user)
    return { songs: [], said: `Deleted “${NAME}”` }
  },
}
// #endregion

const KEY = 'lesson/library-write'
/** Every member's practice playlist, by member, in Playground's own part: what uninstalling deletes. */
const MADE = 'playlists'

/** The songs of the member's practice playlist, read again (with their yes to listening.playlists; else none). */
async function songsOf(id: string | undefined, user: ForUser): Promise<Placed[]> {
  if (!id) return []
  const songs = await library.getPlaylistSongs(id, user).catch(() => [])
  return songs.map(({ id: songId, title }) => ({ id: songId, title }))
}

/** One write the member pressed for, kept for them: the practice playlist after it, and what it did. */
async function written(step: Step, user: ForUser): Promise<Written> {
  // A write that answers clears a refusal kept before it.
  const { refused: _refused, ...was } = (await songstress.storage.get<Written>(KEY, user)) ?? { songs: [], done: [], said: '' }
  // A playlist made before the lesson was started again is still the one it made: never a second.
  const id = was.id ?? (await songstress.storage.get<Record<string, string>>(MADE))?.[user.userId]
  const practice = { id, songs: id === was.id ? was.songs : await songsOf(id, user) }
  const done = was.done.includes(step) ? was.done : [...was.done, step]
  if (step === 'make' && practice.id) return { ...was, ...practice, done, said: `“${NAME}” is there already` }
  if (step !== 'make' && !practice.id) return { ...was, said: `Make “${NAME}” first` }
  const now = step === 'make' ? await make(user) : await WRITES[step]({ id: practice.id as string, songs: practice.songs }, user)
  await songstress.storage.patch(MADE, { [user.userId]: now.id ?? null })
  return { ...now, done }
}

songstress.commands.register<{ step: Step }>('library-write', async ({ step }, { userId }) => {
  // A step this lesson has, never a name every object inherits (`constructor`).
  if (step !== 'make' && !isOwnKey(WRITES, step)) throw new Error(`library-write has no step ${String(step)}`)
  const user = { userId }
  let now: Written
  try {
    now = await written(step, user)
  } catch (error) {
    const code = (error as { code?: string }).code
    const was = (await songstress.storage.get<Written>(KEY, user)) ?? { songs: [], done: [], said: '' }
    // A refusal says what happened: no yes yet, or a playlist changed outside the lesson.
    now = code === 'permission-denied' ? { ...was, refused: 'library.write' } : { ...was, said: `Songstress refused it: ${(error as Error).message}` }
  }
  await songstress.storage.set(KEY, now, user)
})

// Uninstalling Playground deletes the practice playlists it made, each in its member's name.
songstress.hooks.onUninstall(async () => {
  const made = (await songstress.storage.get<Record<string, string>>(MADE)) ?? {}
  for (const [userId, id] of Object.entries(made)) {
    await library.deletePlaylist(id, { userId }).catch((error: unknown) => console.log(`Playground kept ${userId}'s practice playlist: ${String(error)}`))
  }
})
