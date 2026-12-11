import { whereGranted } from '../../kit/guards'
// #region example
import { songstress } from 'songstress/server'
import type { MarkedItem } from 'songstress/server'

const KEY = 'lesson/server-hooks'
type Heard = { at: string; line: string }

/** Keeps what a hook told, for a member who has this lesson open. */
async function heard(userId: string, at: string, line: string) {
  // Who opened the lesson, and until when: the extension's own part.
  const armed = await songstress.storage.get<Record<string, string>>(KEY)
  if ((armed?.[userId] ?? '') < new Date().toISOString()) return
  const user = { userId }
  const was = (await songstress.storage.get<Heard[]>(KEY, user)) ?? []
  // Told at least once: an event already kept is done.
  if (was.some((event) => event.at === at && event.line === line)) return
  await songstress.storage.set(KEY, [{ at, line }, ...was].slice(0, 20), user)
  // useStored shows it on the app's page; a page the server draws (the
  // guide's) shows it when told.
  await songstress.ui.refresh({ page: 'guide-lesson' }, user)
}

const nameOf = (item: MarkedItem) => item.type === 'song' ? item.song.title
  : item.type === 'album' ? item.album.name : item.artist.name

// Each needs listening.read. Refused by the admin, a hook throws at once:
// whereGranted (Playground's) leaves them out, not the whole entry.
whereGranted('listening.read', () => {
  // Reliable: told at least once, in the order things happened.
  songstress.hooks.onFavorite(async (item, event) => {
    const did = event.favorite ? 'Marked' : 'Unmarked'
    await heard(event.userId, event.at, `${did} ${nameOf(item)}`)
  })
  songstress.hooks.onRating(async (item, event) => {
    const line = `Gave ${nameOf(item)} ${event.rating} stars`
    await heard(event.userId, event.at, line)
  })
  // Live only: a play started offline is never told.
  songstress.hooks.onPlay(async (song, play) => {
    await heard(play.userId, play.startedAt, `Started ${song.title}`)
  })
})
// #endregion

whereGranted('listening.read', () =>
  songstress.hooks.onScrobble(async (song, play) => {
    await heard(play.userId, play.playedAt, `Counted a play of ${song.title}`)
  }),
)

/** What is told of the whole server reaches each member listening. */
async function heardByAll(at: string, line: string) {
  const armed = (await songstress.storage.get<Record<string, string>>(KEY)) ?? {}
  for (const userId of Object.keys(armed)) await heard(userId, at, line)
}

const now = () => new Date().toISOString()

// The whole library's changes need library.read; members and Jams, users.read.
whereGranted('library.read', () => {
  songstress.hooks.onPlaylistChange(async (playlist, event) => {
    await heardByAll(event.at, `The playlist ${playlist.name} was ${event.change}`)
  })
  songstress.hooks.onLibraryChange(async (change) => {
    await heardByAll(now(), `The library changed: ${change.added.length} in, ${change.changed.length} changed, ${change.removed.length} out`)
  })
  songstress.hooks.onScanComplete(async (scan) => {
    await heardByAll(scan.finishedAt, `A scan finished: ${scan.added} added, ${scan.removed} removed`)
  })
  songstress.hooks.onAcquired(async (song, event) => {
    await heardByAll(event.at, `${song.title} came into the library`)
  })
  songstress.hooks.onAcquireFailed(async (wanted, event) => {
    await heardByAll(event.at, `${wanted.title} could not be brought in`)
  })
})
whereGranted('users.read', () => {
  songstress.hooks.onUserChange(async (user, event) => {
    await heardByAll(event.at, `${user.name} ${event.change === 'joined' ? 'joined the server' : event.change === 'left' ? 'left the server' : 'changed the name they show'}`)
  })
  songstress.hooks.onJamChange(async (jam, event) => {
    await heardByAll(event.at, `A Jam ${event.change === 'started' || event.change === 'ended' ? event.change : `was ${event.change === 'joined' ? 'joined' : 'left'}`}, ${jam.memberIds.length + jam.others} in it`)
  })
})

// The member who opened the lesson is listened for, 30 minutes from now.
// A merge patch: two members opening it at once both land.
songstress.commands.register('server-hooks-arm', async (_input, { userId }) => {
  const until = new Date(Date.now() + 30 * 60_000).toISOString()
  await songstress.storage.patch(KEY, { [userId]: until })
})

// Once a day by the server's clock: forget whose 30 minutes ended. Left out
// where the admin did not grant jobs, so the lessons after this one still run.
whereGranted('jobs', () => songstress.jobs.register('tidy', async (run) => {
  const armed = (await songstress.storage.get<Record<string, string>>(KEY)) ?? {}
  const ended = Object.keys(armed).filter((userId) => (armed[userId] ?? '') < now())
  if (ended.length > 0) await songstress.storage.patch(KEY, Object.fromEntries(ended.map((userId) => [userId, null])))
  run.progress(1, 1, ended.length === 1 ? 'Forgot 1 member' : `Forgot ${ended.length} members`)
}))
