// What the pet does, from what the player tells this app. A move of its own
// that loops (idle, running, waiting) and, over it, one that plays once
// (waving at a new song, jumping at a like, failed when a song cannot play)
// before the pet goes back to its loop. Pure: the overlay feeds it the client
// hooks and draws what it says.

import { animation, type Animation, type Move } from './format'

export type Loop = 'idle' | 'running' | 'waiting'
type Once = 'waving' | 'jumping' | 'failed'

export interface Mood {
  loop: Loop
  once: Once | null
  /** Counts each move that plays once, so the same move plays again. */
  beat: number
  /** The song in the player, as far as this app was told. */
  song: string | null
  /** When the move that plays once is over, in milliseconds (`Date.now()`). */
  until: number
}

export type MoodEvent =
  | { type: 'track'; song: string | null; playing: boolean }
  | { type: 'play'; song: string | null }
  | { type: 'pause' }
  | { type: 'progress' }
  | { type: 'waiting' }
  | { type: 'failed' }
  | { type: 'liked'; song: string }

export const RESTING: Mood = { loop: 'idle', once: null, beat: 0, song: null, until: 0 }

/** A move that plays once, from now: it is over when its frames are. */
function once(mood: Mood, move: Once, now: number): Pick<Mood, 'once' | 'beat' | 'until'> {
  return { once: move, beat: mood.beat + 1, until: now + animation(move).durations.reduce((sum, ms) => sum + ms, 0) }
}

function onTrack(mood: Mood, song: string | null, playing: boolean, now: number): Mood {
  if (song === null) return { ...RESTING, beat: mood.beat }
  const loop = playing ? 'running' : 'idle'
  if (song === mood.song) return { ...mood, loop }
  return { ...mood, loop, song, ...once(mood, 'waving', now) }
}

/** The pet's next mood, after one thing the player told at `now`. A move
 * that played once and is over is dropped first, so a later change of loop
 * does not play it again. */
export function nextMood(before: Mood, event: MoodEvent, now: number): Mood {
  const mood = before.once !== null && now >= before.until ? { ...before, once: null } : before
  switch (event.type) {
    case 'track':
      return onTrack(mood, event.song, event.playing, now)
    case 'play':
      return { ...mood, loop: 'running', once: mood.once === 'failed' ? null : mood.once, song: event.song ?? mood.song }
    case 'pause':
      return { ...mood, loop: 'idle', once: null }
    case 'progress':
      // The app tells no play when a song that was loading starts to sound.
      return mood.loop === 'waiting' ? { ...mood, loop: 'running' } : mood
    case 'waiting':
      return { ...mood, loop: 'waiting' }
    case 'failed':
      return { ...mood, loop: 'idle', ...once(mood, 'failed', now) }
    case 'liked':
      return event.song === mood.song ? { ...mood, ...once(mood, 'jumping', now) } : mood
  }
}

/** What the sprite plays for a mood: its first move, whether it loops, and the loop it goes on to. */
export interface Playing extends Animation {
  key: string
  move: Move
  loop: boolean
  then?: Animation & { loop: true }
}

export function playing(mood: Mood): Playing {
  if (mood.once === null) return { key: `${mood.loop}-${mood.beat}`, move: mood.loop, loop: true, ...animation(mood.loop) }
  return {
    key: `${mood.once}-${mood.beat}`,
    move: mood.once,
    loop: false,
    ...animation(mood.once),
    then: { ...animation(mood.loop), loop: true },
  }
}
