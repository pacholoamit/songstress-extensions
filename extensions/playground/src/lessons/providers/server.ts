// Runs a practice provider in place (shape, D4): the same object the server
// would ask, its method called here for the member who pressed, its answer
// handed back to the lesson's page. Nothing reaches Songstress's own search,
// lyrics, pictures, radio or downloads this way.

import { songstress } from 'songstress/server'
import { inPlace } from './source'

/** One call: the practice part (`catalogue`, or a kind), the method, and what it is given before its context. */
export interface InPlace {
  readonly part: string
  readonly method: string
  readonly args?: readonly unknown[]
}

/** What the call answered, or the failure it threw: a `ProviderFailure`'s code, else a provider broken for now. */
export type Ran = { readonly answer: unknown } | { readonly failure: { readonly code: string; readonly message: string; readonly retryAfterS?: number } }

songstress.commands.register<InPlace>('provider-run', async ({ part, method, args = [] }, { userId }) => {
  const provider = inPlace[part] as Record<string, unknown> | undefined
  const call = provider?.[method]
  if (typeof call !== 'function') throw new Error(`Playground has no practice ${part} that answers ${method}`)
  try {
    // A play is the member's own, as Songstress hands one to a scrobble source: the runner names them.
    const asked = args.map((arg) => (isPlay(arg) ? { ...arg, userId } : arg))
    const value: Ran = { answer: (await call.apply(provider, [...asked, { userId }])) ?? null }
    return { value }
  } catch (error) {
    // A failure is read by its code, never by its class (the Errors lesson).
    const { code, message, retryAfterS } = error as { code?: string; message?: string; retryAfterS?: number }
    const value: Ran = { failure: { code: code ?? 'broken', message: message ?? String(error), retryAfterS } }
    return { value }
  }
})

const isPlay = (arg: unknown): arg is object => typeof arg === 'object' && arg !== null && 'song' in arg && 'playedAt' in arg
