// The host's one function, found as the API's members find it (src/host.ts:
// under Symbol.for('songstress.host') on the global object), for what the
// runtime itself asks: a mount's push, and the hooks of songstress/ui, which
// call members by name so that songstress/ui never imports songstress/client
// and its tables.

const HOST = Symbol.for('songstress.host')

/** Calls a member of the host; rejects when no host is there. */
export async function callHost(member: string, args: readonly unknown[]): Promise<unknown> {
  const host = (globalThis as { [HOST]?: { call(member: string, args: readonly unknown[]): unknown } })[HOST]
  if (!host) throw new Error('songstress: no host to call')
  return host.call(member, args)
}
