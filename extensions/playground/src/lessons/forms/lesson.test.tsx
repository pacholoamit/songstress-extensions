import type { FormValues } from 'songstress'
import { songstress } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { clientHost, lessonContext } from '../../kit/testing'
import { nodesOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The form is a server page, and the
// mock host submits no form screen: its steps are taken on the server's page,
// "Send" is run as the app runs it (the command, with the values by name), and
// what the command kept reaches the lesson page as a write by server code does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const steps = lesson.test
const at = (step: object) => steps.findIndex((candidate) => JSON.stringify(candidate) === JSON.stringify(step))
const SEND = at({ press: 'Send' })

/** On the server: the form's page walked to its Send, then the command run with what the person filled in. */
async function sentOnTheServer(values: FormValues): Promise<unknown> {
  host = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  await import('../../server')
  const form = await host.mount('page', 'form')
  await walk(form, steps.slice(1, SEND), { host })
  const outcome = await host.run('form-done', undefined, { source: 'form', values })
  expect(outcome).toEqual({ action: { type: 'toast', message: 'Sent' } })
  const kept = await songstress.storage.get('lesson/forms', { userId: 'member' })
  host.remove()
  return kept
}

it('draws a form of the six kinds of field and one button that sends them', async () => {
  host = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  await import('../../server')
  const form = await host.mount('page', 'form')
  const screen = form.tree as { ok: boolean; tree: { type: string; submit: { command: string } } }
  expect(screen.tree).toMatchObject({ type: 'form', submit: { command: 'form-done' } })
  const kinds = nodesOf(screen.tree).map((node) => node.type).filter((type) => type !== 'form')
  expect(new Set(kinds)).toEqual(new Set(['text-field', 'picker', 'date-picker', 'slider', 'switch', 'checkbox']))
})

it('is done once the form is opened, and sent while the lesson is open', async () => {
  const values = { name: 'Late drives', mood: 'calm', songs: 20, shuffle: false, mine: false }
  const kept = await sentOnTheServer(values)
  expect(kept).toEqual({ values, source: 'form' })

  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('forms'))
  const opened = await page.press('Open the practice form')
  expect(opened).toEqual({ type: 'navigate', to: { page: 'form' }, present: 'sheet' })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, [{ expect: 'text', text: 'Nothing sent yet' }])
  await host.setStored('lesson/forms', kept as never)
  await walk(page, steps.slice(SEND + 1), { host })
  await page.unmount()
})
