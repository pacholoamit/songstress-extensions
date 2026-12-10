import { describe, it } from 'vitest'
import { songstress as client } from '../../client'
import { songstress as server } from '../../server'
import { holdRefusedCase, REFUSED_CASES } from '../../test/refused'

// Conformance case 109 (SPEC.md, section 8): a register whose permission is
// not granted, made through the SDK's own objects on the mock host, held to
// the table the server and the apps are held to
// (testdata/data/refused-registers.json).

/** Calls a member by its path on the side's `songstress`, as an entry does (`songstress.jobs.register(...)`). */
const viaSdk = (side: 'server' | 'client') => (member: string, args: unknown[]) => {
  const path = member.split('.')
  const name = path.pop() as string
  const owner = path.reduce<Record<string, unknown>>((at, key) => at[key] as Record<string, unknown>, (side === 'server' ? server : client) as never)
  return (owner[name] as (...given: unknown[]) => unknown).apply(owner, args)
}

describe('a register refused for a permission', () => {
  it.each(REFUSED_CASES)('109. $side: $name', async (c) => {
    await holdRefusedCase(c, () => viaSdk(c.side))
  })
})
