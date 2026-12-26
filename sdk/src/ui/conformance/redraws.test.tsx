import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { Action, ClientInfo, CommandOutcome, RefreshTarget } from '../../api/index'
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
// A command that answers with a question is not done until the command the
// answer goes to is: the page is rendered once, at the end of the chain.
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
  /** What the command a question's answer goes to (`then`) answers. */
  then?: Action | null
  /** The person closes the question asked (a pick, an input), or says no to a confirm. */
  unanswered?: boolean
  drawn: number
}

const TABLE = JSON.parse(readFileSync(new URL('../../../testdata/data/redraws.json', import.meta.url), 'utf8')) as { cases: Case[] }

const PAGES = [
  { id: 'count', title: 'Count', render: 'server' },
  { id: 'other', title: 'Other', render: 'server' },
]
const COMMANDS = [
  { id: 'add', title: 'Add' },
  { id: 'then', title: 'Then' },
]
const said = (tree: unknown) => JSON.stringify(tree)

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

/** A server entry whose page shows how many times its commands ran, and whose button does `press`; its command asks
 * for `refreshes` to be rendered again, for the member who ran it, and the command a question's answer goes to
 * answers `then`. */
function counting(press: Action, answer: () => CommandOutcome | undefined, refreshes?: RefreshTarget, then?: Action | null) {
  host = createMockHost({ side: 'server', manifest: { contributes: { pages: PAGES, commands: COMMANDS } } })
  let count = 0
  server.commands.register('add', async (_input, context) => {
    count += 1
    if (refreshes) await server.ui.refresh(refreshes, { userId: context.userId })
    return answer()
  })
  server.commands.register('then', async () => {
    count += 1
    return then ? { action: then } : undefined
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

/** Carries on where a command's answer leads, as a person answering it does: a confirm's yes, a pick's first item, an
 * input's words, each command run by the test; what the last of them answered. */
async function follow(on: MockHost, answered: Action | undefined): Promise<Action | undefined> {
  if (answered?.type === 'confirm') return follow(on, answered.action)
  if (answered?.type === 'invoke') return follow(on, await runs(on, answered))
  if (answered?.type === 'pick') return follow(on, (await on.run(answered.command, answered.input, { source: 'pick', answer: answered.items[0]?.id }))?.action)
  if (answered?.type === 'input') return follow(on, (await on.run(answered.command, answered.input, { source: 'input', answer: 'Morning' }))?.action)
  return answered
}

/** The action of the button `title` on the notice `answered` is. */
const buttonOf = (answered: Action | undefined, title: string): Action | undefined =>
  answered?.type === 'notify' ? answered.buttons?.find((button) => button.title === title)?.action : undefined

/** A row whose question the mock never shows: a confirm whose yes runs no command, which it answers yes as it hands it
 * back (`host.navigated` shows the yes), so the no of one is the apps' alone. */
const answeredAtOnce = (row: Case): boolean => row.unanswered === true && row.answers?.type === 'confirm' && !('command' in row.answers.action)

describe('110. a server page drawn again after a press (testdata/data/redraws.json)', () => {
  for (const row of TABLE.cases.filter((one) => !answeredAtOnce(one))) {
    it(`${row.name}: rendered again ${row.drawn} time(s)`, async () => {
      const { on, count } = counting(
        row.press,
        () => {
          if (row.fails) throw new Error('Tunelog is down.')
          return row.answers ? { action: row.answers } : undefined
        },
        row.refreshes,
        row.then,
      )
      const page = await on.mount('page', 'count')
      const before = page.renders
      const handed = await page.press('Press')
      let answered: Action | undefined
      if (row.fails) await expect(runs(on, handed)).rejects.toThrow('Tunelog is down.')
      else answered = await runs(on, handed)
      if (row.unanswered) {
        // A question asked: nothing is drawn until the person closes it, and then nothing more runs.
        expect(page.renders).toBe(before)
        await on.dismiss()
      }
      if ('then' in row) {
        // A question asked: nothing is drawn until the command its answer goes to has run too.
        expect(page.renders).toBe(before)
        answered = await follow(on, answered)
      }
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

describe('110. a question the person closes unanswered (host.dismiss)', () => {
  const PICK: Action = { type: 'pick', title: 'Add how many?', items: [{ id: 'one', title: 'One' }], command: 'then' }

  it('none shown: nothing to close, and it says so', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => undefined)
    await on.mount('page', 'count')
    await expect(on.dismiss()).rejects.toThrow('No question is shown')
  })

  it('a confirm a press hands back, its yes a command: closed, the command is the test’s no more, and nothing is drawn', async () => {
    const { on, count } = counting({ type: 'confirm', title: 'Add one?', action: { type: 'invoke', command: 'add' } }, () => undefined)
    const page = await on.mount('page', 'count')
    const before = page.renders
    await page.press('Press')
    await on.dismiss()
    expect(page.renders).toBe(before)
    expect(count()).toBe(0)
  })

  it('a confirm whose yes runs no command is answered yes as it is handed back: shown never, the page left undrawn', async () => {
    const OPEN: Action = { type: 'confirm', title: 'Open it?', action: { type: 'navigate', to: { page: 'other' } } }
    const { on } = counting({ type: 'invoke', command: 'add' }, () => ({ action: OPEN }))
    const page = await on.mount('page', 'count')
    const before = page.renders
    expect(await runs(on, await page.press('Press'))).toEqual(OPEN)
    await expect(on.dismiss()).rejects.toThrow('No question is shown')
    expect(page.renders).toBe(before)
  })

  it('a question answered is shown no more: only the one shown now is closed', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => ({ action: PICK }))
    const page = await on.mount('page', 'count')
    await runs(on, await page.press('Press'))
    await on.run('then', undefined, { source: 'pick', answer: 'one' })
    await expect(on.dismiss()).rejects.toThrow('No question is shown')
    expect(said(page.tree)).toContain('Pressed 2 times')
  })

  it('one asked while another is shown puts that one away unanswered: its page is drawn once, as the apps draw it', async () => {
    const { on, count } = counting({ type: 'invoke', command: 'add' }, () => ({ action: PICK }))
    const first = await on.mount('page', 'count')
    const second = await on.mount('page', 'count')
    const [one, two] = [first.renders, second.renders]
    await runs(on, await first.press('Press'))
    expect(first.renders).toBe(one)
    await runs(on, await second.press('Press'))
    expect([first.renders - one, second.renders - two]).toEqual([1, 0])
    await on.dismiss()
    expect([first.renders - one, second.renders - two]).toEqual([1, 1])
    expect(count()).toBe(2)
  })

  it('in an app older than API 0.1.17, closing it draws nothing, as nothing answered a refresh', async () => {
    const { on } = counting({ type: 'invoke', command: 'add' }, () => ({ action: PICK }))
    const page = await on.mount('page', 'count', { client: { platform: 'web', ui: 3, capabilities: { clientCode: true, views: true } } })
    const before = page.renders
    await runs(on, await page.press('Press'))
    await on.dismiss()
    expect(page.renders).toBe(before)
  })
})

describe('110. the app says it draws such a page again (ClientCapabilities.redraws); one older than API 0.1.17 does not', () => {
  /** An app as one older than API 0.1.17 says itself: no `redraws`. */
  const OLDER: ClientInfo = { platform: 'web', ui: 3, capabilities: { clientCode: true, views: true } }

  /** A server entry whose command asks for its page itself where the app it was run from does not say `redraws`: the
   * one line an author writes for an older app. */
  function serving() {
    host = createMockHost({ side: 'server', manifest: { contributes: { pages: PAGES, commands: COMMANDS } } })
    let count = 0
    server.commands.register('add', async (_input, context) => {
      count += 1
      if (!context.client?.capabilities.redraws) await server.ui.refresh({ page: 'count' }, { userId: context.userId })
    })
    server.ui.pages.register('count', () => (
      <Stack>
        <Text>{`Pressed ${count} times`}</Text>
        <Button title="Press" onPress={{ type: 'invoke', command: 'add' }} />
      </Stack>
    ))
    return host
  }

  it('the mock app says so to a render, a mount and the command a person ran; a command code ran is told no app', async () => {
    host = createMockHost({ side: 'server', manifest: { contributes: { pages: PAGES, commands: COMMANDS } } })
    const told: unknown[] = []
    server.commands.register('add', async (_input, context) => void told.push(context.client?.capabilities.redraws))
    server.ui.pages.register('count', (context) => {
      told.push(context.client.capabilities.redraws)
      return <Button title="Press" onPress={{ type: 'invoke', command: 'add' }} />
    })
    await host.render('page', 'count')
    const page = await host.mount('page', 'count')
    await runs(host, await page.press('Press'))
    await host.run('add')
    await host.run('add', undefined, { source: 'code' })
    // The render, the mount, the command the press ran, the page drawn again after it, a person's run, code's run.
    expect(told).toEqual([true, true, true, true, true, undefined])
  })

  it('an app older than API 0.1.17 does not draw the page again once a command ends', async () => {
    const { on, count } = counting({ type: 'invoke', command: 'add' }, () => undefined)
    const page = await on.mount('page', 'count', { client: OLDER })
    const before = page.renders
    await runs(on, await page.press('Press'))
    expect(count()).toBe(1)
    expect(page.renders).toBe(before)
    expect(said(page.tree)).toContain('Pressed 0 times')
  })

  it('the command a press ran is told the app the page is held in: the older one draws the page once, by its ui.refresh', async () => {
    const on = serving()
    const page = await on.mount('page', 'count', { client: OLDER })
    const before = page.renders
    await runs(on, await page.press('Press'))
    expect(page.renders - before).toBe(1)
    expect(said(page.tree)).toContain('Pressed 1 times')
  })

  it('in an app that says redraws, the same command asks nothing, and the page is drawn once, by the app', async () => {
    const on = serving()
    const page = await on.mount('page', 'count')
    const before = page.renders
    await runs(on, await page.press('Press'))
    expect(page.renders - before).toBe(1)
    expect(said(page.tree)).toContain('Pressed 1 times')
  })
})
