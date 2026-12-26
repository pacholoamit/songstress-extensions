import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { liveWordsOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. What the member does on Playground's
// settings page is played by the test: a setting saved as Settings saves it
// (`host.setSetting`), and the button under the settings run on a mock server
// first.

let host: MockHost | undefined

afterEach(() => host?.remove())

const MINE = { greeting: 'Good evening', times: 2, loud: true }

it('says the member’s own greeting, read by naming them', async () => {
  vi.resetModules()
  host = await serverHost({ settings: Object.fromEntries(Object.entries(MINE).map(([key, value]) => [key, (userId: string | undefined) => (userId === 'ana' ? value : undefined)])) })
  expect(await host.run('settings-say', undefined, { userId: 'ana', source: 'settings' })).toEqual({ action: { type: 'toast', message: 'GOOD EVENING GOOD EVENING' } })
  expect(await songstress.storage.get('lesson/settings', { userId: 'ana' })).toEqual({ said: 'GOOD EVENING GOOD EVENING' })
})

/** The lesson's page in an app where nothing of the settings was changed yet: each holds the manifest's default. */
async function lessonPage() {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', lessonContext('settings')) }
}

it('is done once a change to Greeting was heard and the button under the settings ran', async () => {
  const { app, page } = await lessonPage()
  const steps = lesson.test
  await walk(page, [...steps.slice(0, 1), { expect: 'text', text: 'full' }, { expect: 'text', text: 'Not set' }])
  expect(liveWordsOf(page.tree)).toEqual(expect.arrayContaining(['Greeting, yours', 'Hello', 'full', 'Not set']))
  await walk(page, steps.slice(1, 3), { host: app, app: { 'change greeting': () => app.setSetting('greeting', 'Good evening') } })
  await walk(page, [{ expect: 'text', text: 'Good evening' }])
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, steps.slice(3), { host: app, app: { 'say greeting': () => app.setStored('lesson/settings', { said: 'Good evening' }) } })
  await page.unmount()
})

it('hears a change to Greeting saved in Settings, the lesson’s page not shown', async () => {
  const { app, page } = await lessonPage()
  // The person leaves the lesson for Settings ▸ Extensions ▸ Playground: its page is no longer shown.
  await page.unmount()
  await app.setSetting('greeting', 'Good evening')
  const back = await app.mount('page', 'lesson', lessonContext('settings'))
  await walk(back, [{ expect: 'text', text: 'Heard: greeting changed' }])
  expect(showsDone(back.tree)).toBe(false)
  await back.unmount()
})

it('counts a greeting said on the settings page, the lesson’s page not shown', async () => {
  const { app, page } = await lessonPage()
  // Both steps are taken there: Greeting changed, then the button under the settings pressed.
  await page.unmount()
  await app.setSetting('greeting', 'Good evening')
  await app.setStored('lesson/settings', { said: 'Good evening' })
  const back = await app.mount('page', 'lesson', lessonContext('settings'))
  await walk(back, [{ expect: 'done' }])
  await back.unmount()
})
