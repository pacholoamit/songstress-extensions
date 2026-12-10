import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { Action, CommandOutcome, RefreshTarget } from '../../api/index'
import { songstress as client } from '../../client'
import { songstress as server } from '../../server'
import { createMockHost, type MockHost } from '../../testing'
import { Button, Stack, Text, TextInput, useState } from '../../ui'

// Conformance case 110: a page its server entry renders is drawn again once
// a command run from it ends (SPEC.md section 10, Live; API 0.1.17), unless
// what it answered opens another page. The mock host held to the apps'
// table (testdata/data/redraws.json, which the web and the phones read too):
// a press hands the invoke back, the test runs its command (`host.run`), and
// the page is rendered again as an app draws it then, with nothing waited on.
// A command's `ui.refresh` renders the target it names for the member it
// names, as the apps render it (SPEC.md section 10, Live).

interface Case {
  name: string
  press: Action
  answers?: Action | null
  fails?: boolean
  /** What the command asks to render again while it runs (`ui.refresh`). */
  refreshes?: RefreshTarget
  /** The notice's button the person presses once the press is done. */
  noticeButton?: string
  drawn: number
}

const TABLE = JSON.parse(readFileSync(new URL('../../../testdata/data/redraws.json', import.meta.url), 'utf8')) as { cases: Case[] }

const PAGES = [
  { id: 'count', title: 'Count', render: 'server' },
  { id: 'other', title: 'Other', render: 'server' },
]
const COMMANDS = [{ id: 'add', title: 'Add' }]
const said = (tree: unknown) => JSON.stringify(tree)

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

/** A server entry whose page shows how many times its command ran, and whose button does `press`; its command asks
 * for `refreshes` to be rendered again, for the member who ran it. */
function counting(press: Action, answer: () => CommandOutcome | undefined, refreshes?: RefreshTarget) {
  host = createMockHost({ side: 'server', manifest: { contributes: { pages: PAGES, commands: COMMANDS } } })
  let count = 0
  server.commands.register('add', async (_input, context) => {
    count += 1
    if (refreshes) await server.ui.refresh(refreshes, { userId: context.userId })
    return answer()
  })
  server.ui.pages.register('count', () => (
    <Stack>
      <Text>{`Pressed ${count} times`}</Text>
      <Button title="Press" onPress={press} />
      <TextInput label="Note" value="" onChange={{ type: 'invoke', command: 'add' }} />
    </Stack>
  ))
  server.ui.pages.register('other', () => <Text>Somewhere else</Text>)
  return { on: host, count: () => count }
}

/** Runs the command an action handed back names, as a test does: what it answered. */
async function runs(on: MockHost, handed: Action | undefined): Promise<Action | undefined> {
  if (handed?.type !== 'invoke') return undefined
  return (await on.run(handed.command, handed.input, { source: 'action' }))?.action
}

/** The action of the button `title` on the notice `answered` is. */
const buttonOf = (answered: Action | undefined, title: string): Action | undefined =>
  answered?.type === 'notify' ? answered.buttons?.find((button) => button.title === title)?.action : undefined

describe('110. a server page drawn again after a press (testdata/data/redraws.json)', () => {
  for (const row of TABLE.cases) {
    it(`${row.name}: rendered again ${row.drawn} time(s)`, async () => {
      const { on, count } = counting(
        row.press,
        () => {
          if (row.fails) throw new Error('Tunelog is down.')
          return row.answers ? { action: row.answers } : undefined
        },
        row.refreshes,
      )
      const page = await on.mount('page', 'count')
      const before = page.renders
      const handed = await page.press('Press')
      let answered: Action | undefined
      if (row.fails) await expect(runs(on, handed)).rejects.toThrow('Tunelog is down.')
      else answered = await runs(on, handed)
      // What the command changed is what the page shows once it is drawn again.
      if (row.drawn > 0 && count() > 0) expect(said(page.tree)).toContain(`Pressed ${count()} times`)
      if (row.noticeButton) await runs(on, buttonOf(answered, row.noticeButton))
      expect(page.renders - before).toBe(row.drawn)
    })
  }

  it('a text field’s letters run its command and render nothing more, as in the apps', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => undefined)
    const page = await on.mount('page', 'count')
    const before = page.renders
    const handed = await page.change('Note', 'hum')
    await runs(on, handed)
    expect(page.renders).toBe(before)
  })

  it('a command the test runs that no press handed back renders nothing', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => undefined)
    const page = await on.mount('page', 'count')
    const before = page.renders
    await on.run('add')
    expect(page.renders).toBe(before)
  })

  it('a page unmounted before its command ran is rendered no more', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => undefined)
    const page = await on.mount('page', 'count')
    const handed = await page.press('Press')
    await page.unmount()
    const renders = page.renders
    await runs(on, handed)
    expect(page.renders).toBe(renders)
  })

  it('a command the test runs that calls ui.refresh: the page shows what it changed, with no wait', async () => {
    const { on, count } = counting({ type: 'invoke', command: 'add' }, () => undefined, { page: 'count' })
    const page = await on.mount('page', 'count')
    const before = page.renders
    await on.run('add')
    expect(page.renders - before).toBe(1)
    expect(said(page.tree)).toContain(`Pressed ${count()} times`)
  })

  it('ui.refresh renders the target for the member it names, every one showing, and none other', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => undefined)
    const mine = await on.mount('page', 'count', { userId: 'ana' })
    const again = await on.mount('page', 'count', { userId: 'ana' })
    const theirs = await on.mount('page', 'count', { userId: 'bo' })
    const other = await on.mount('page', 'other', { userId: 'ana' })
    const before = [mine, again, theirs, other].map((page) => page.renders)
    await server.ui.refresh({ page: 'count' }, { userId: 'ana' })
    expect([mine, again, theirs, other].map((page, index) => page.renders - (before[index] ?? 0))).toEqual([1, 1, 0, 0])
  })

  it('ui.refresh with nothing showing renders nothing and says nothing', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => undefined, { page: 'count' })
    const page = await on.mount('page', 'count')
    await page.unmount()
    const renders = page.renders
    await expect(on.run('add')).resolves.toBeUndefined()
    expect(page.renders).toBe(renders)
  })

  it('a target that asks to be rendered again while it renders is that render: nothing more, no hang', async () => {
    host = createMockHost({ side: 'server', manifest: { contributes: { pages: PAGES, commands: COMMANDS } } })
    server.ui.pages.register('count', async (context) => {
      await server.ui.refresh({ page: 'count' }, { userId: context.userId })
      return <Text>Here</Text>
    })
    const page = await host.mount('page', 'count')
    expect(page.renders).toBe(1)
    await server.ui.refresh({ page: 'count' }, { userId: 'member' })
    expect(page.renders).toBe(2)
  })

  it('client code’s ui.refresh renders its own page again, from inside a press too', async () => {
    host = createMockHost({ side: 'client', manifest: { contributes: { pages: [{ id: 'mine', title: 'Mine', render: 'client' }], commands: COMMANDS } } })
    let shown = 0
    client.ui.pages.register('mine', () => (
      <Stack>
        <Text>{`Shown ${(shown += 1)}`}</Text>
        <Button title="Again" onPress={() => void client.ui.refresh({ page: 'mine' })} />
      </Stack>
    ))
    const page = await host.mount('page', 'mine')
    const before = page.renders
    await client.ui.refresh({ page: 'mine' })
    expect(page.renders).toBeGreaterThan(before)
    const pressed = page.renders
    await page.press('Again')
    expect(page.renders).toBeGreaterThan(pressed)
    await page.unmount()
  })

  it('a page its client code draws is not rendered again by it: its own state redraws it', async () => {
    host = createMockHost({ side: 'client', manifest: { contributes: { pages: [{ id: 'mine', title: 'Mine', render: 'client' }], commands: COMMANDS } } })
    client.commands.register('add', async () => undefined)
    function Mine() {
      const [shown] = useState('mine')
      return (
        <Stack>
          <Text>{shown}</Text>
          <Button title="Press" onPress={{ type: 'invoke', command: 'add' }} />
        </Stack>
      )
    }
    client.ui.pages.register('mine', () => <Mine />)
    const page = await host.mount('page', 'mine')
    const before = page.renders
    await runs(host, await page.press('Press'))
    expect(page.renders).toBe(before)
    await page.unmount()
  })
})
