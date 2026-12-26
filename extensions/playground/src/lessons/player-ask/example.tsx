// #region example
import { type RepeatMode, songstress } from 'songstress/client'

const { player } = songstress

// Each member says yes to this for their own player. Ask where that
// stands before you offer a control: "not yet" is an answer, no failure.
export async function mayControl() {
  const stands = await songstress.host.permissions()
  return stands['player.control'] === 'granted'
}

// Shuffle and repeat are the person's own: a lesson that changes them puts
// them back as they were.
export interface Kept { shuffle: boolean, repeat: RepeatMode }
export const setShuffle = (on: boolean) => player.setShuffle(on)
export const setRepeat = (mode: RepeatMode) => player.setRepeat(mode)
export async function putBack(kept: Kept) {
  await player.setShuffle(kept.shuffle)
  await player.setRepeat(kept.repeat)
}

// Songs played in place of the queue: right after a press of yours, or
// on a queue with no song. Over a paused song, not-available.
export async function playPractice() {
  const { items } = await songstress.library.listSongs({ limit: 3 })
  const ids = items.map((song) => song.id)
  await player.playSongs(ids)
  return ids
}

// Each asks what its words say, as the app's own controls do.
export const CONTROLS = {
  'Pause it': () => player.pause(),
  'Play it': () => player.play(),
  'Back to its start': () => player.seek(0),
  'Next song': () => player.next(),
  'Previous song': () => player.previous(),
}

// Shown, never run here: the volume stays yours. 0 to 1.
export const halfVolume = () => player.setVolume(0.5)
// #endregion
