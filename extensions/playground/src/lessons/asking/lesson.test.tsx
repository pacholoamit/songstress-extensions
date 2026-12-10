import type { CommandOutcome, JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. Each question's command runs on
// the server: the chain is answered on a mock server as the app answers it
// (the pick's id, then the input's text), and in the app each command keeps
// what the server's kept, as a write of server code's reaches the page.

let host: MockHost | undefined

afterEach(() => host?.remove())

const kept = () => songstress.storage.get<JsonValue>('lesson/asking', { userId: 'member' })

// A picture, as the app reads a file the person picked: a PNG's first bytes.
const PICTURE = { name: 'Reyna.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) }

/** The three questions answered on a mock server: what each command answered, and what it kept after. */
async function onTheServer() {
  vi.resetModules()
  host = await serverHost()
  const picked = await host.run('asking-picked', undefined, { source: 'pick', answer: 'Reyna' })
  const input = picked?.action?.type === 'input' ? picked.action : undefined
  const said = await host.run('asking-said', input?.input, { source: 'input', answer: 'See you at eight' })
  const afterSaid = await kept()
  const uploaded = await host.upload('asking-uploaded', [PICTURE], { folder: 'playground/asking' })
  const afterUpload = await kept()
  const files = host.files().map((file) => file.name)
  await host.run('asking-forget', undefined, { source: 'action' })
  const afterForget = await kept()
  host.remove()
  return { picked, said, uploaded, afterSaid, afterUpload, afterForget, files }
}

it('asks the second question from the first one’s answer, and keeps what the last was told', async () => {
  const server = await onTheServer()
  expect(server.picked?.action).toMatchObject({ type: 'input', title: 'A line for Reyna', required: true, command: 'asking-said', input: { to: 'Reyna' } })
  expect(server.said).toEqual({ action: { type: 'toast', message: 'Sent to Reyna' } })
  expect(server.afterSaid).toEqual({ to: 'Reyna', said: 'See you at eight', source: 'input' })
  expect(server.files).toEqual(['playground/asking/reyna.png'])
  expect(server.afterUpload).toEqual({ to: 'Reyna', said: 'See you at eight', source: 'input', picture: 'playground/asking/reyna.png' })
  expect(server.afterForget).toEqual({ forgotten: true })
})

it('is done once a line was written and forgotten on a yes', async () => {
  const server = await onTheServer()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  // In the app the commands are the server's: each answers and keeps what the server's did.
  const standIn = (command: string, outcome: CommandOutcome | undefined, value: JsonValue | undefined) =>
    songstress.commands.register(command, async () => {
      if (value !== undefined) await app.setStored('lesson/asking', value)
      return outcome
    })
  standIn('asking-picked', server.picked, undefined)
  standIn('asking-said', server.said, server.afterSaid)
  standIn('asking-forget', undefined, server.afterForget)
  const page = await app.mount('page', 'lesson', lessonContext('asking'))
  await walk(page, [{ expect: 'text', text: 'Nothing asked yet' }])
  const pick = await page.press('Write to a friend')
  expect(pick?.type === 'pick' && pick.items.map((item) => item.title)).toEqual(['Prince', 'Reyna', 'Edward', 'JC', 'Pach'])
  // The pick's answer is a question again: the walk answers it as the app would.
  const asked = await app.run('asking-picked', undefined, { source: 'pick', answer: 'Reyna' })
  expect(asked?.action?.type).toBe('input')
  await app.run('asking-said', { to: 'Reyna' }, { source: 'input', answer: 'See you at eight' })
  await walk(page, lesson.test.slice(3, 4))
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4), { host: app })
  await page.unmount()
})

it('asks for a picture of the device, and reads the same on a phone', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('asking', PHONE))
  expect(await page.press('Add a picture')).toEqual({ type: 'upload', title: 'A picture for them', accept: ['image'], folder: 'playground/asking', command: 'asking-uploaded' })
  expect(await page.press('Forget it')).toMatchObject({ type: 'confirm', destructive: true, action: { type: 'invoke', command: 'asking-forget' } })
  await host.setStored('lesson/asking', { to: 'JC', said: 'Hi', source: 'input', picture: 'playground/asking/JC.png' })
  await walk(page, [{ expect: 'text', text: 'Kept: playground/asking/JC.png' }])
  await page.unmount()
})
