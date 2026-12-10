// The pet above the app (web and desktop): one overlay, a decoration the
// pointer passes through, that the app's own name tag moves and hides. It
// plays what the player tells this app (mood.ts): running while a song plays,
// idle when paused, waving at a new song, jumping at a like, waiting while a
// song loads, failed when one cannot play. A member who listens privately
// tells it nothing, and it idles.
//
// Everything it shows is read when it appears, each time its code starts (the
// app may start it again at any time): the player through usePlayer(), the
// member's choice of pet, size and showing from the store, which follows each
// change the Pets page makes on any app of theirs (a stored store, SDK
// 0.1.16). Until the store has answered it draws nothing, never Prince as
// though he were chosen. Only the moves that play once come from hooks, and a
// start loses nothing but one of those.

import type { Disposable } from 'songstress'
import { songstress } from 'songstress/client'
import { HStack, Spacer, Sprite, Stack, createStoredStore, shallow, useEffect, useHydrated, usePlayer, useReducer, useState, useStore, useStored } from 'songstress/ui'
import { CELL } from './format'
import { RESTING, nextMood, playing, type Loop, type Mood, type MoodEvent } from './mood'
import { DEFAULT_PREFS, KEYS, chosenPet, readOwnPets, readPrefs, type Pet, type Prefs } from './pets'

const moodAfter = (mood: Mood, event: MoodEvent): Mood => nextMood(mood, event, Date.now())

/** A song that is loading, or that could not play: the pet waits, or rests,
 * until it sounds. */
interface Held {
  song: string | null
  state: 'waiting' | 'failed'
}

/** The loop the pet plays, from the player as it is now. */
function loopOf(song: string | null, plays: boolean, held: Held | null): Loop {
  if (!plays || song === null) return 'idle'
  if (held?.song === song) return held.state === 'waiting' ? 'waiting' : 'idle'
  return 'running'
}

/** Listens with one hook. A released app (0.57.0 and older) throws as a hook
 * the member has not allowed is registered: that costs this hook alone, and
 * the others are still heard. */
function listen(register: () => Disposable): Disposable | null {
  try {
    return register()
  } catch {
    return null
  }
}

/** The pet's mood: its loop from the player as usePlayer() reads it when the
 * pet appears and follows it after, so whatever told what when, the pet plays
 * the player as it is; and the moves that play once, from a new song and the
 * moments no state holds (a like, a song that fails). `ready` is whether the
 * member's choice is read: the pet draws nothing before, and its hello waits
 * for it. */
function useMood(ready: boolean): Mood {
  const player = usePlayer()
  const [mood, tell] = useReducer(moodAfter, RESTING)
  const [held, setHeld] = useState<Held | null>(null)
  const song = player?.song?.id ?? null
  const plays = player?.playing ?? false
  const read = ready && player !== undefined
  // A new song waves (the first the pet reads too: it waves hello as it
  // first shows). Not read yet, or never (private listening): the pet idles.
  useEffect(() => {
    if (read) tell({ type: 'track', song, playing: plays })
  }, [read, song])
  useEffect(() => {
    const listening = [
      listen(() =>
        songstress.hooks.onFavorite((item, event) => {
          if (item.type === 'song' && event.favorite) tell({ type: 'liked', song: item.song.id })
        }),
      ),
      listen(() =>
        songstress.hooks.onPlaybackState((state, item) => {
          if (state !== 'waiting' && state !== 'failed') return
          setHeld({ song: item?.id ?? null, state })
          if (state === 'failed') tell({ type: 'failed' })
        }),
      ),
      // The app tells no play when a song that was loading starts to sound.
      listen(() => songstress.hooks.onProgress(() => setHeld(null))),
    ]
    return () => {
      for (const listener of listening) listener?.dispose()
    }
  }, [])
  // A move that played once and is over is dropped, so a later loop does not play it again.
  const over = mood.once !== null && Date.now() >= mood.until
  return { ...mood, once: over ? null : mood.once, loop: loopOf(song, plays, held) }
}

/** The member's choice, kept in their part of the store, where the server's code writes it. */
const prefs = createStoredStore(KEYS.prefs, DEFAULT_PREFS)

/** The member's pet, size and showing, as the store holds them now; null
 * until both reads have answered (their choice, and the pets they added, one
 * of which they may have chosen), so the default is never drawn as though it
 * were chosen. */
function useChoice(): { prefs: Prefs; pet: Pet } | null {
  const chosen = useStore(prefs, readPrefs, shallow)
  const choiceRead = useHydrated(prefs)
  const [own, , ownLoading] = useStored<unknown>(KEYS.pets, null)
  if (!choiceRead || ownLoading) return null
  return { prefs: chosen, pet: chosenPet(chosen, readOwnPets(own)) }
}

function PetOverlay() {
  const choice = useChoice()
  const mood = useMood(choice !== null)
  if (!choice?.prefs.shown) return null
  const { prefs, pet } = choice
  const play = playing(mood)
  const sprite = (
    <Sprite
      key={play.key}
      source={pet.source}
      frameWidth={CELL.width}
      frameHeight={CELL.height}
      row={play.row}
      frames={play.frames}
      durations={play.durations}
      loop={play.loop}
      then={play.then}
      width="fill"
      grow={prefs.size === 'small'}
    />
  )
  // The box is a cell's size: large fills it, medium leaves a step of room
  // around it, small takes half of it, beside an empty half.
  if (prefs.size === 'large') return sprite
  if (prefs.size === 'medium') return <Stack padding="large">{sprite}</Stack>
  return (
    <HStack gap="none" wrap={false}>
      <Spacer grow />
      {sprite}
    </HStack>
  )
}

songstress.ui.overlays.register('pet', () => <PetOverlay />)
