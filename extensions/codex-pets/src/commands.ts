// What the Pets page's controls run, on the server: choose a pet, its size,
// whether it shows, and remove a pet the member added. Each keeps the
// member's choice and draws the page again.

import { songstress, type CommandOutcome } from 'songstress/server'
import { loadChoice, saveChoice } from './choice'
import { DEFAULT_PREFS, allPets, isSize } from './pets'

const AGAIN: CommandOutcome = { action: { type: 'refresh' } }

/** A command's input, read as an object (a control's `invoke` hands `{ value }`). */
function fields(input: unknown): Record<string, unknown> {
  return typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
}

songstress.commands.register('choose', async (input, context) => {
  const choice = await loadChoice(context.userId)
  const pet = allPets(choice.own).find((one) => one.id === fields(input).pet)
  if (!pet) return { action: { type: 'toast', message: 'That pet is not here any more.', tone: 'warning' } }
  await saveChoice(context.userId, { ...choice, prefs: { ...choice.prefs, pet: pet.id } })
  return AGAIN
})

songstress.commands.register('resize', async (input, context) => {
  const size = fields(input).value
  if (!isSize(size)) return AGAIN
  const choice = await loadChoice(context.userId)
  await saveChoice(context.userId, { ...choice, prefs: { ...choice.prefs, size } })
  return AGAIN
})

songstress.commands.register('show', async (input, context) => {
  const shown = fields(input).value
  if (typeof shown !== 'boolean') return AGAIN
  const choice = await loadChoice(context.userId)
  await saveChoice(context.userId, { ...choice, prefs: { ...choice.prefs, shown } })
  return AGAIN
})

songstress.commands.register('remove-pet', async (input, context) => {
  const { userId } = context
  const choice = await loadChoice(userId)
  const pet = choice.own.find((one) => one.id === fields(input).pet)
  if (!pet) return AGAIN
  for (const file of await songstress.storage.files.list(`pets/${pet.id}/`, { userId })) {
    await songstress.storage.files.delete(file.name, { userId })
  }
  const own = choice.own.filter((one) => one.id !== pet.id)
  const prefs = choice.prefs.pet === pet.id ? { ...choice.prefs, pet: DEFAULT_PREFS.pet } : choice.prefs
  await saveChoice(userId, { prefs, own }, true)
  return AGAIN
})
