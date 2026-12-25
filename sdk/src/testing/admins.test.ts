import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { CommandContext, Side } from '../api/index'
import { songstress as client } from '../client'
import type { Command } from '../manifest/types.generated'
import { songstress as server } from '../server'
import { createMockHost, type MockHost } from '../testing'

// Whose a command is, on the mock host: one the manifest marks `admin` is
// refused a member the test did not name an admin. Held to the golden table
// the server and the apps are held to (testdata/data/admin-commands.json).

const TABLE = JSON.parse(readFileSync(new URL('../../testdata/data/admin-commands.json', import.meta.url), 'utf8')) as {
  menus: string[]
  commands: { declared: Command; refused: string | null }[]
  ways: { source: CommandContext['source']; what: string }[]
}
const MANIFEST = {
  permissions: { storage: { reason: 'To keep what a person picked.' } },
  contributes: {
    commands: TABLE.commands.map(({ declared }) => declared),
    menus: Object.fromEntries(TABLE.menus.map((menu) => [menu, TABLE.commands.map(({ declared }) => ({ command: declared.id }))])),
  },
}

let host: MockHost
let ran: string[] = []
afterEach(() => host.remove())

/** An entry of a side, which keeps the name of each command of its own that ran. */
function entryOf(side: Side): void {
  ran = []
  const { commands } = side === 'server' ? server : client
  for (const { declared } of TABLE.commands) if (declared.run === side) commands.register(declared.id, () => void ran.push(declared.id))
}

/** Runs a command the way named, as the test's own member. */
function runAs({ id, run }: Command, source: CommandContext['source']): Promise<unknown> {
  if (source === 'upload') return host.upload(id, [{ name: 'notes.txt', data: 'Notes' }])
  // Client code runs one of its own entry's by its call; the server entry is told of client code by the source alone.
  if (source === 'code' && run === 'client') return client.commands.execute(id)
  return host.run(id, undefined, { source })
}

const cases = TABLE.commands.flatMap((command) => TABLE.ways.map((way) => ({ ...command, ...way, id: command.declared.id })))

describe('whose a command is (testdata/data/admin-commands.json)', () => {
  it.each(cases)('$id by $what', async ({ declared, refused, source }) => {
    host = createMockHost({ side: declared.run, manifest: MANIFEST })
    entryOf(declared.run)
    if (refused === null) await runAs(declared, source)
    else {
      await expect(runAs(declared, source)).rejects.toMatchObject({ code: 'permission-denied', message: expect.stringContaining(refused) })
      // An upload that is refused keeps nothing.
      expect(host.files()).toEqual([])
    }
    expect(ran).toEqual(refused === null ? [declared.id] : [])
    host.remove()

    host = createMockHost({ side: declared.run, manifest: MANIFEST, admins: ['member'] })
    entryOf(declared.run)
    await runAs(declared, source)
    expect(ran).toEqual([declared.id])
  })
})

describe('an admin in a test', () => {
  it('is a member the test names by id, and nobody else is one', async () => {
    host = createMockHost({ manifest: MANIFEST, admins: ['ada'] })
    entryOf('server')
    await host.run('test', undefined, { userId: 'ada' })
    await expect(host.run('test', undefined, { userId: 'ben' })).rejects.toThrow("createMockHost({ admins: ['ben'] })")
    await expect(host.run('test')).rejects.toThrow('Only an admin of this server')
    expect(ran).toEqual(['test'])
  })
})
