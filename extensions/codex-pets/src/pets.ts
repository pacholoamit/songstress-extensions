// The pets a member can choose from, and what they chose. Both entries read
// these: the server draws the page and the status item, the client the
// overlay. A member's choice lives in their part of the store, so it is the
// same on each of their devices and outlasts a restart.

import prince from '../assets/prince/pet.json'
import reyna from '../assets/reyna/pet.json'

/** How large the pet is drawn above the app. */
export type PetSize = 'small' | 'medium' | 'large'

/** What a member chose: which pet, how large, and whether it shows. */
export interface Prefs {
  pet: string
  size: PetSize
  shown: boolean
}

/** A pet a member added: the folder its files are in, its name, its sheet. */
export interface OwnPet {
  id: string
  name: string
  file: string
}

/** Where a sprite finds a pet's sheet: in the package, or in the member's files. */
export type SheetSource = { asset: string } | { file: string }

/** A pet as the page, the status item and the overlay draw it. */
export interface Pet {
  id: string
  name: string
  description?: string
  source: SheetSource
  own: boolean
}

/** The two pets that come with the extension, from their own pet.json. */
export const BUILT_IN: readonly Pet[] = [prince, reyna].map((pet) => ({
  id: pet.displayName.toLowerCase(),
  name: pet.displayName,
  description: pet.description,
  source: { asset: `assets/${pet.displayName.toLowerCase()}/${pet.spritesheetPath}` },
  own: false,
}))

export const DEFAULT_PREFS: Prefs = { pet: 'prince', size: 'medium', shown: true }

/** Where a member's choice and their own pets are kept. */
export const KEYS = { prefs: 'prefs', pets: 'pets' } as const

/** Every pet a member can choose: the two that come with it, then theirs. */
export function allPets(own: readonly OwnPet[]): Pet[] {
  return [...BUILT_IN, ...own.map((pet) => ({ id: pet.id, name: pet.name, source: { file: pet.file }, own: true }))]
}

/** The pet a member chose, or the first one when theirs is gone. */
export function chosenPet(prefs: Prefs, own: readonly OwnPet[]): Pet {
  const pets = allPets(own)
  return pets.find((pet) => pet.id === prefs.pet) ?? pets[0]
}

const SIZES: readonly PetSize[] = ['small', 'medium', 'large']

/** A size, when the value is one. */
export function isSize(value: unknown): value is PetSize {
  return SIZES.includes(value as PetSize)
}

/** What the store held, read as a choice: anything missing or wrong is the default's. */
export function readPrefs(stored: unknown): Prefs {
  const held = typeof stored === 'object' && stored !== null ? (stored as Partial<Prefs>) : {}
  return {
    pet: typeof held.pet === 'string' && held.pet !== '' ? held.pet : DEFAULT_PREFS.pet,
    size: isSize(held.size) ? held.size : DEFAULT_PREFS.size,
    shown: typeof held.shown === 'boolean' ? held.shown : DEFAULT_PREFS.shown,
  }
}

/** What the store held, read as a member's own pets: those whole, in order. */
export function readOwnPets(stored: unknown): OwnPet[] {
  if (!Array.isArray(stored)) return []
  return stored.filter(
    (pet): pet is OwnPet =>
      typeof pet === 'object' && pet !== null && ['id', 'name', 'file'].every((key) => typeof (pet as Record<string, unknown>)[key] === 'string'),
  )
}
