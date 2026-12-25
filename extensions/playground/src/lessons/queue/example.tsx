// #region example
import type { QueueAction, QueueState } from 'songstress/client'
import { songstress } from 'songstress/client'

const { queue } = songstress

// The queue's changes are each member's own yes, as the player's are: ask
// where it stands before you offer one.
export async function mayChange() {
  const stands = await songstress.host.permissions()
  return stands['player.control'] === 'granted'
}

// What is to come, and each change to it, however it was made.
export const readQueue = () => queue.get()
export const onQueue = (heard: (now: QueueState) => void) =>
  songstress.hooks.onQueueChange(heard)

// The places of the songs this code added that are still to come: never
// the song playing, never one of the person's.
export const oursOf = (now: QueueState, ours: readonly string[]) =>
  now.songs.flatMap((song, at) =>
    at > now.index && ours.includes(song.id) ? [{ at, song }] : [])

// An add needs no press: up to 2,000 songs still to come.
export const addNext = (ids: string[]) => queue.add(ids, { next: true })

// A move or a removal names the song at its place: one moved meanwhile is
// refused, never another taken. Each needs a press of the person's.
export async function swap(now: QueueState, ours: readonly string[]) {
  const [first, second] = oursOf(now, ours)
  if (first && second) await queue.move(second.at, first.at, second.song.id)
}
export async function takeOut(now: QueueState, ours: readonly string[]) {
  // From the last, so the places before it hold.
  for (const { at, song } of oursOf(now, ours).reverse()) {
    await queue.remove(at, song.id)
  }
}

// A button's action: the app adds it, as its own Add to queue does.
export const atTheEnd = (id: string): QueueAction =>
  ({ type: 'queue', what: { songIds: [id] } })

// Shown, never run here: it takes every song to come, the person's too.
export const clearAll = () => queue.clear()
// #endregion
