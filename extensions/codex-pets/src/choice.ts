// A member's choice, as the server entry reads and keeps it in their part of
// the store, and how their open apps follow it: the overlay reads the store,
// which every app of theirs hears change (SDK 0.1.16), the status item is
// drawn again, and the overlay's showing is the server's own word, which every
// device of theirs follows.

import { songstress } from 'songstress/server'
import { KEYS, readOwnPets, readPrefs, type OwnPet, type Prefs } from './pets'

export interface Choice {
  prefs: Prefs
  own: OwnPet[]
}

/** What a member chose, and the pets they added. */
export async function loadChoice(userId: string): Promise<Choice> {
  const [prefs, own] = await Promise.all([songstress.storage.get(KEYS.prefs, { userId }), songstress.storage.get(KEYS.pets, { userId })])
  return { prefs: readPrefs(prefs), own: readOwnPets(own) }
}

/** Keeps a member's choice (and their pets, when they changed): the overlay
 * in each of their open apps follows the store by itself. Then the status item
 * is drawn again and the overlay shown or hidden; a telling that fails leaves
 * the choice kept. */
export async function saveChoice(userId: string, choice: Choice, petsChanged = false): Promise<void> {
  if (petsChanged) await songstress.storage.set(KEYS.pets, choice.own, { userId })
  await songstress.storage.set(KEYS.prefs, choice.prefs, { userId })
  await Promise.allSettled([
    songstress.ui.refresh({ status: 'pet' }, { userId }),
    choice.prefs.shown ? songstress.ui.overlays.show('pet', { userId }) : songstress.ui.overlays.hide('pet', { userId }),
  ])
}
