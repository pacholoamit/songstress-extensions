import type { CommandContext, CommandHandler, CommandOutcome, StoredFile } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import manifest from '../songstress.json'
import { judge } from './sheet'
import { spriteIn, wordsIn } from './testing'

// Adding a pet of one's own: the files the app kept, the command that reads
// them, and its refusals.

let host: MockHost

beforeEach(async () => {
  host = createMockHost({ manifest })
  vi.resetModules()
  await import('./server')
})

afterEach(() => host.remove())

/** A PNG's first bytes: its signature and the header that says its size. */
function png(width: number, height: number): Uint8Array {
  const size = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...size(width), ...size(height), 8, 6, 0, 0, 0, 0, 0, 0, 0])
}

/** A WebP's first bytes. */
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x16, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x58, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0xff, 0x05, 0, 0x4f, 0x07, 0])

const PET_JSON = JSON.stringify({ id: 'luna', displayName: 'Luna', description: 'A third dog.', spritesheetPath: 'spritesheet.webp', spriteVersionNumber: 1 })

/** The folder the page names for the next pet. */
async function folder(): Promise<string> {
  const drawn = await host.render('page', 'pets')
  const add = JSON.stringify(drawn).match(/"folder":"pets\/(pet-[a-z0-9]+)"/)
  if (!add) throw new Error('the page asks for no upload')
  return add[1]
}

/** An upload as a server carries it out: the files kept, then the command run
 * with what was kept. The server measures every image it keeps (the size of a
 * WebP too); songstress/testing's store measures a PNG alone, so the sizes a
 * server would tell are laid over what it kept. */
async function upload(files: { name: string; data: Uint8Array | string; size?: [number, number] }[], pet?: string) {
  const id = pet ?? (await folder())
  const named = files.map((file) => ({ ...file, kept: `pets/${id}/${file.name}` }))
  // Kept as the app keeps them; a command that changes nothing stands in for add-pet here.
  await host.upload('resize', named, { folder: `pets/${id}` })
  const kept: StoredFile[] = host.files().filter((file) => named.some((one) => one.kept === file.name))
  for (const file of named) {
    const stored = kept.find((one) => one.name === file.kept)
    if (stored && file.size) Object.assign(stored, { width: file.size[0], height: file.size[1] })
  }
  const run = host.registered<CommandHandler>('commands.register', 'add-pet')
  const context: CommandContext = { userId: 'member', source: 'upload', answer: kept.map((file) => file.name), files: kept }
  return { id, outcome: (await run({ pet: id }, context)) as CommandOutcome | undefined }
}

const SHEET: [number, number] = [1536, 1872]

it('adds a pet from its sheet and its pet.json, chooses it, and draws it everywhere', async () => {
  const { id, outcome } = await upload([
    { name: 'pet.json', data: PET_JSON },
    { name: 'spritesheet.webp', data: WEBP, size: SHEET },
  ])
  expect(outcome).toMatchObject({ action: { type: 'toast', message: 'Luna is your pet now.' } })
  const drawn = await host.render('page', 'pets')
  expect(wordsIn(drawn)).toEqual(expect.arrayContaining(['Luna', 'Yours', 'Luna is with you', 'Remove Luna', 'Choose Prince']))
  expect(spriteIn(await host.render('status', 'pet'))?.source).toEqual({ file: `pets/${id}/spritesheet.webp` })
  const kept = (key: string) => host.calls.filter((call) => call.member === 'storage.set' && call.args[0] === key).at(-1)?.args[1]
  expect(kept('prefs')).toMatchObject({ pet: id })
  expect(kept('pets')).toMatchObject([{ id, name: 'Luna', file: `pets/${id}/spritesheet.webp` }])
})

it('asks the name when no pet.json came with the sheet, then adds it', async () => {
  const { id, outcome } = await upload([{ name: 'luna.webp', data: WEBP, size: SHEET }])
  expect(outcome).toMatchObject({ action: { type: 'input', title: 'Name your pet', required: true, command: 'name-pet' } })
  const asked = outcome?.action as { input: unknown }
  expect(await host.run('name-pet', asked.input, { source: 'input', answer: '  Biscuit  ' })).toMatchObject({
    action: { message: 'Biscuit is your pet now.' },
  })
  expect(wordsIn(await host.render('page', 'pets'))).toContain('Biscuit is with you')
  expect(host.files().map((file) => file.name)).toEqual([`pets/${id}/luna.webp`])
})

it('asks the name when the pet.json says none', async () => {
  const { outcome } = await upload([
    { name: 'pet.json', data: '{"id":"x"}' },
    { name: 'spritesheet.webp', data: WEBP, size: SHEET },
  ])
  expect(outcome).toMatchObject({ action: { type: 'input' } })
})

it('refuses a sheet that is not a WebP, says why, and keeps none of it', async () => {
  const { outcome } = await upload([{ name: 'spritesheet.png', data: png(1536, 1872) }])
  expect(outcome).toMatchObject({
    action: { type: 'notify', tone: 'warning', message: 'spritesheet.png is a PNG image. A Codex pet’s spritesheet is a WebP image.' },
  })
  expect(host.files()).toEqual([])
})

it('refuses a WebP of another size, and says the format’s', async () => {
  const { outcome } = await upload([{ name: 'tiny.webp', data: WEBP, size: [800, 600] }])
  expect(outcome).toMatchObject({
    action: { message: 'tiny.webp is 800 x 600 pixels. A Codex pet’s spritesheet is 1536 x 1872 pixels: 8 columns by 9 rows of 192 x 208.' },
  })
  expect(host.files()).toEqual([])
})

it('refuses a pet.json alone, and two sheets at once', async () => {
  expect((await upload([{ name: 'pet.json', data: PET_JSON }])).outcome).toMatchObject({ action: { message: expect.stringMatching(/^No spritesheet came with it/) } })
  const two = await upload([
    { name: 'a.webp', data: WEBP, size: SHEET },
    { name: 'b.webp', data: WEBP, size: SHEET },
  ])
  expect(two.outcome).toMatchObject({ action: { message: expect.stringMatching(/^That is more than one picture/) } })
  expect(host.files()).toEqual([])
})

it('refuses an upload into a folder a pet already has', async () => {
  const { id } = await upload([{ name: 'pet.json', data: PET_JSON }, { name: 'spritesheet.webp', data: WEBP, size: SHEET }])
  const again = await upload([{ name: 'other.webp', data: WEBP, size: SHEET }], id)
  expect(again.outcome).toMatchObject({ action: { message: 'This page was out of date. Open Pets again, then add the pet.' } })
  expect(host.files().map((file) => file.name)).toEqual([`pets/${id}/pet.json`, `pets/${id}/spritesheet.webp`])
})

it('removes a pet the member added, its files, and goes back to Prince', async () => {
  const { id } = await upload([{ name: 'pet.json', data: PET_JSON }, { name: 'spritesheet.webp', data: WEBP, size: SHEET }])
  expect(await host.run('remove-pet', { pet: id })).toMatchObject({ action: { type: 'refresh' } })
  expect(host.files()).toEqual([])
  const words = wordsIn(await host.render('page', 'pets'))
  expect(words).toContain('Prince is with you')
  expect(words).not.toContain('Luna')
})

it('reads what the app kept as one pet, by type and size', () => {
  const file = (name: string, type: StoredFile['type'], size?: [number, number]): StoredFile => ({
    name: `pets/pet-1/${name}`,
    type,
    size: 10,
    sha256: '0'.repeat(64),
    updatedAt: '2026-12-01T10:00:00Z',
    ...(size ? { width: size[0], height: size[1] } : {}),
  })
  expect(judge([file('a.jpg', 'image/jpeg', SHEET)])).toEqual({ refusal: 'a.jpg is a JPEG image. A Codex pet’s spritesheet is a WebP image.' })
  expect(judge([file('a.webp', 'image/webp')])).toMatchObject({ refusal: expect.stringMatching(/^a\.webp is a size Songstress could not read/) })
  expect(judge([file('a.webp', 'image/webp', SHEET), file('pet.json', 'application/json')])).toMatchObject({ sheet: { name: 'pets/pet-1/a.webp' }, about: { name: 'pets/pet-1/pet.json' } })
})
