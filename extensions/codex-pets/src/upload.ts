// A pet of the member's own. The page's "Add a pet" asks for its files (an
// upload action, into the member's part of the files, `pets/<folder>/`);
// the app keeps them and runs `add-pet` with what it kept. Code never holds
// the bytes, but it is told each image's type and size, so a sheet that is
// not the Codex format's is refused, with a sentence that says what is wrong,
// and deleted. The pet's name comes from its pet.json; without one the
// member is asked for it (`name-pet`).

import { songstress, type CommandOutcome, type StoredFile } from 'songstress/server'
import { loadChoice, saveChoice, type Choice } from './choice'
import { MAX_NAME, cleanName, judge } from './sheet'

/** The displayName of an uploaded pet.json, when it has one. */
async function nameIn(about: StoredFile | undefined, userId: string): Promise<string | null> {
  if (!about) return null
  const file = await songstress.storage.files.read(about.name, { userId })
  if (!file || !('text' in file)) return null
  try {
    return cleanName((JSON.parse(file.text) as { displayName?: unknown }).displayName)
  } catch {
    return null
  }
}

/** Deletes the files under pets/ that belong to no pet of the member's, but those just kept. */
async function sweep(userId: string, choice: Choice, kept: readonly StoredFile[]): Promise<void> {
  const owned = new Set(choice.own.map((pet) => `pets/${pet.id}/`))
  const fresh = new Set(kept.map((file) => file.name))
  for (const file of await songstress.storage.files.list('pets/', { userId })) {
    const folder = file.name.slice(0, file.name.indexOf('/', 'pets/'.length) + 1)
    if (!owned.has(folder) && !fresh.has(file.name)) await songstress.storage.files.delete(file.name, { userId })
  }
}

/** Keeps the new pet among the member's own, chooses it, and draws the page again. */
async function welcome(userId: string, choice: Choice, pet: { id: string; name: string; file: string }): Promise<CommandOutcome> {
  const own = [...choice.own.filter((one) => one.id !== pet.id), pet]
  await saveChoice(userId, { own, prefs: { ...choice.prefs, pet: pet.id } }, true)
  await songstress.ui.refresh({ page: 'pets' }, { userId }).catch(() => undefined)
  return { action: { type: 'toast', message: `${pet.name} is your pet now.`, tone: 'success' } }
}

/** The folder the page named for this upload. */
function folderOf(input: unknown): string | null {
  const pet = typeof input === 'object' && input !== null ? (input as { pet?: unknown }).pet : undefined
  return typeof pet === 'string' && /^pet-[a-z0-9]+$/.test(pet) ? pet : null
}

songstress.commands.register('add-pet', async (input, context) => {
  const { userId } = context
  const kept = context.files ?? []
  const choice = await loadChoice(userId)
  await sweep(userId, choice, kept)
  const id = folderOf(input)
  const verdict = id && !choice.own.some((pet) => pet.id === id) ? judge(kept) : { refusal: 'This page was out of date. Open Pets again, then add the pet.' }
  if ('refusal' in verdict) {
    for (const file of kept) await songstress.storage.files.delete(file.name, { userId })
    return { action: { type: 'notify', title: 'That is not a Codex pet', message: verdict.refusal, tone: 'warning' } }
  }
  const pet = { id: id as string, file: verdict.sheet.name }
  const name = await nameIn(verdict.about, userId)
  if (name) return welcome(userId, choice, { ...pet, name })
  return {
    action: {
      type: 'input',
      title: 'Name your pet',
      prompt: 'No pet.json came with it to say its name.',
      placeholder: 'Biscuit',
      maxLength: MAX_NAME,
      required: true,
      submit: 'Add',
      command: 'name-pet',
      input: pet,
    },
  }
})

songstress.commands.register('name-pet', async (input, context) => {
  const { userId } = context
  const pet = input as { id?: unknown; file?: unknown }
  const name = cleanName(context.answer)
  const choice = await loadChoice(userId)
  const sheet = typeof pet.file === 'string' && typeof pet.id === 'string' && pet.file.startsWith(`pets/${pet.id}/`) ? pet.file : null
  const there = sheet !== null && (await songstress.storage.files.list(sheet, { userId })).some((file) => file.name === sheet)
  if (!name || !there) return { action: { type: 'toast', message: 'The pet was not added. Add it again.', tone: 'warning' } }
  return welcome(userId, choice, { id: pet.id as string, name, file: sheet })
})
