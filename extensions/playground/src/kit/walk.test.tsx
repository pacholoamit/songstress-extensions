import { type MockHost, mount } from 'songstress/testing'
import { Badge, Glyph, List, ListItem, Stack } from 'songstress/ui'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from './testing'
import { stillCounting } from './tree'
import { walk } from './walk'

// A step waits for what the live page shows, never for a name the code
// section happens to hold: the code of a lesson names what its example shows
// later, and a wait that read it would pass before the example drew it.

vi.mock('../lessons/index', async () => ({ LESSONS: (await import('./fixture')).FIXTURE }))
vi.mock('../lessons/course', async () => ({ COURSE: (await import('./fixture')).FIXTURE }))

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../client')
})

afterEach(() => host.remove())

it('finds what the live part and the lesson show', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('welcome'))
  await walk(page, [{ expect: 'text', text: 'Do the first row' }, { press: 'Do the first row' }, { expect: 'done' }])
  await page.unmount()
})

it('never takes the code section for the page', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('welcome'))
  await expect(walk(page, [{ wait: 'const greeting', seconds: 0.1 }])).rejects.toThrow(/Step 1, .*"const greeting" never showed/)
  await expect(walk(page, [{ expect: 'text', text: 'Hello</Text>' }])).rejects.toThrow(/never showed/)
  await page.unmount()
})

it('takes no lesson for done while a finished row still says how far it came', async () => {
  const Finished = ({ says }: { says: string }) => (
    <Stack>
      <Badge key="done" text="Done" />
      <List>
        <ListItem id="do-1" title="Add up all 900 songs." subtitle={says} leading={<Glyph name="check" tone="success" />} />
      </List>
    </Stack>
  )
  const whole = await mount(<Finished says="Three of three kinds opened" />)
  await walk(whole, [{ expect: 'done' }])
  await whole.unmount()
  const left = await mount(<Finished says="600 of 900" />)
  expect(stillCounting(left.tree)).toEqual(['600 of 900'])
  await left.unmount()
})
