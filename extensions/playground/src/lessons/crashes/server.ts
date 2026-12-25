import { songstress } from 'songstress/server'
import { SONGS, secondsOf } from './songs'

const KEY = 'lesson/crashes'

// #region example
/** How far the work came, and what it found so far. */
export interface Place {
  songs: number
  seconds: number
}

// 300 songs a call: each ends long before the 15 seconds a command has, and
// holds two numbers in memory, never the whole list.
const SLICE = 300

songstress.commands.register('crashes-work', async (_input, { userId }) => {
  // The place is kept, never held in a variable: the next call may be the
  // first of a new instance.
  let { songs, seconds } = await songstress.storage.get<Place>(KEY,
    { userId }) ?? { songs: 0, seconds: 0 }
  const end = Math.min(songs + SLICE, SONGS)
  for (; songs < end; songs += 1) seconds += secondsOf(songs)
  await songstress.storage.set(KEY, { songs, seconds }, { userId })
})
// #endregion
