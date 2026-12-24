// The status item: the chosen pet, idling in the player bar of the web and
// desktop apps (the phones draw no status items). A tap opens the Pets page.
// It needs no song, so it draws for a member who listens privately too.

import { songstress } from 'songstress/server'
import { loadChoice } from './choice'
import { CELL, animation } from './format'
import { chosenPet } from './pets'

songstress.ui.status.register('pet', async (context) => {
  const { prefs, own } = await loadChoice(context.userId)
  const pet = chosenPet(prefs, own)
  return {
    sprite: { type: 'sprite', source: pet.source, frameWidth: CELL.width, frameHeight: CELL.height, ...animation('idle'), description: pet.name },
    tooltip: `${pet.name}, your pet`,
    action: { type: 'navigate', to: { page: 'pets' } },
  }
})
