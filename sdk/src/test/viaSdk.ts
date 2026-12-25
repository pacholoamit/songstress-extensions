import { songstress as client } from '../client'
import { songstress as server } from '../server'

/** Calls a member by its path on the side's `songstress`, as an entry does (`songstress.jobs.register(...)`): the
 * conformance cases reach the mock host this way, never through its bridge. */
export const viaSdk = (side: 'server' | 'client') => (member: string, args: unknown[]) => {
  const path = member.split('.')
  const name = path.pop() as string
  const owner = path.reduce<Record<string, unknown>>((at, key) => at[key] as Record<string, unknown>, (side === 'server' ? server : client) as never)
  return (owner[name] as (...given: unknown[]) => unknown).apply(owner, args)
}
