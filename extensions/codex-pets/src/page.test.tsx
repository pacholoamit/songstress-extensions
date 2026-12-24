import type { Action, ClientInfo } from 'songstress'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import manifest from '../songstress.json'
import { row, spriteIn, wordsIn } from './testing'

// The Pets page, its commands and the status item, as the server draws and
// runs them for a member.

let host: MockHost

beforeEach(async () => {
  host = createMockHost({ manifest })
  vi.resetModules()
  await import('./server')
})

afterEach(() => host.remove())

/** What the server code last kept under `key` for the member. */
const stored = (key: string) => host.calls.filter((call) => call.member === 'storage.set' && call.args[0] === key).at(-1)?.args[1]

const phone: ClientInfo = { platform: 'ios', ui: 3, capabilities: { clientCode: false, views: false, canvas: false, overlays: false, inAppViews: false } }

async function page(client?: ClientInfo) {
  const drawn = await host.render('page', 'pets', client ? { client } : {})
  if (!drawn.ok) throw new Error(`the page was not drawn: ${drawn.reason}`)
  return drawn.tree
}

/** Carries out what a press answered, as an app does: a server page's control runs its command. */
async function carry(action: Action | undefined) {
  if (action?.type !== 'invoke') throw new Error(`expected a command to run, got ${JSON.stringify(action)}`)
  return host.run(action.command, action.input, { source: 'action' })
}

/** The nodes of a tree of one type, in order. */
function nodesIn(node: unknown, type: string): Record<string, unknown>[] {
  if (typeof node !== 'object' || node === null) return []
  const own = (node as { type?: unknown }).type === type ? [node as Record<string, unknown>] : []
  return [...own, ...Object.values(node).flatMap((value) => nodesIn(value, type))]
}

it('shows Prince chosen, Reyna beside him, at medium size and shown', async () => {
  const tree = await page()
  const words = wordsIn(tree)
  expect(words).toEqual(expect.arrayContaining(['Your pet', 'Prince', 'Reyna', 'Chosen', 'Prince is with you', 'Choose Reyna', 'Add a pet']))
  expect(words).not.toContain('Yours')
  expect(nodesIn(tree, 'sprite').map((sprite) => [sprite.source, sprite.row])).toEqual([
    [{ asset: 'assets/prince/spritesheet.webp' }, row('review')],
    [{ asset: 'assets/reyna/spritesheet.webp' }, row('review')],
  ])
  expect(nodesIn(tree, 'segmented')).toMatchObject([{ label: 'Size', value: 'medium' }])
  expect(nodesIn(tree, 'switch')).toMatchObject([{ label: 'Show the pet', value: true }])
  expect(words.some((word) => word.startsWith('Here your pet is on this page'))).toBe(false)
})

it('asks for a pet’s files into a folder of its own', async () => {
  const add = nodesIn(await page(), 'button').find((button) => button.title === 'Add a pet')
  expect(add?.action).toMatchObject({ type: 'upload', accept: ['image', 'json'], many: true, command: 'add-pet' })
  const { folder, input } = (add?.action ?? {}) as { folder: string; input: { pet: string } }
  expect(folder).toBe(`pets/${input.pet}`)
  expect(input.pet).toMatch(/^pet-[a-z0-9]+$/)
})

it('says on a phone that the pet is on this page there', async () => {
  const words = wordsIn(await page(phone))
  expect(words).toContain('Here your pet is on this page. It walks above the pages, and sits in the player, in the web and desktop apps.')
})

it('chooses another pet, kept in the member’s store that every app of theirs follows', async () => {
  const pets = await host.mount('page', 'pets')
  expect(await carry(await pets.press('Choose Reyna'))).toMatchObject({ action: { type: 'refresh' } })
  expect(stored('prefs')).toMatchObject({ pet: 'reyna' })
  // No message carries it: the overlay reads the store (SDK 0.1.16).
  expect(host.posts).toEqual([])
  expect(wordsIn(await page())).toEqual(expect.arrayContaining(['Reyna is with you', 'Choose Prince']))
  expect(spriteIn(await host.render('status', 'pet'))?.source).toEqual({ asset: 'assets/reyna/spritesheet.webp' })
})

it('changes the size, and hides and shows the pet on every device', async () => {
  const pets = await host.mount('page', 'pets')
  await carry(await pets.change('Size', 'large'))
  await carry(await pets.change('Show the pet', false))
  expect(host.surface('member').overlays).toEqual({ pet: false })
  expect(stored('prefs')).toEqual({ pet: 'prince', size: 'large', shown: false })
  const tree = await page()
  expect(nodesIn(tree, 'segmented')).toMatchObject([{ value: 'large' }])
  expect(nodesIn(tree, 'switch')).toMatchObject([{ value: false }])
  await host.run('show', { value: true })
  expect(host.surface('member').overlays).toEqual({ pet: true })
})

it('keeps each member’s choice their own', async () => {
  await host.run('choose', { pet: 'reyna' }, { userId: 'ana' })
  expect(wordsIn(await page())).toContain('Prince is with you')
  expect(wordsIn((await host.render('page', 'pets', { userId: 'ana' })) as unknown)).toContain('Reyna is with you')
})

it('refuses a pet that is not there', async () => {
  expect(await host.run('choose', { pet: 'rex' })).toMatchObject({ action: { type: 'toast', tone: 'warning' } })
  expect(await host.run('resize', { value: 'huge' })).toMatchObject({ action: { type: 'refresh' } })
  expect(host.posts).toEqual([])
})

it('shows the chosen pet idling in the player, and opens Pets at a tap', async () => {
  const status = await host.render('status', 'pet')
  expect(status).toMatchObject({ tooltip: 'Prince, your pet', action: { type: 'navigate', to: { page: 'pets' } } })
  expect(spriteIn(status)).toMatchObject({ source: { asset: 'assets/prince/spritesheet.webp' }, row: row('idle'), frames: 6, frameWidth: 192, frameHeight: 208 })
})
