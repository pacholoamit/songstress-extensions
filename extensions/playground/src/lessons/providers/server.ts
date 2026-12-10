// Runs a practice provider in place (shape, D4): the same object the server
// would ask, its method called here for the member who pressed, its answer
// handed back to the lesson's page. Nothing reaches Songstress's own search,
// lyrics, pictures, radio or downloads this way.

import { songstress } from 'songstress/server'
import { isOwnKey } from '../../kit/guards'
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
  // Only a practice part's own methods: never one an object inherits.
  const provider = isOwnKey(inPlace, part) ? (inPlace[part] as Record<string, unknown>) : undefined
  const call = provider && isOwnKey(provider, method) ? provider[method] : undefined
  if (typeof call !== 'function') throw new Error(`Playground has no practice ${part} that answers ${method}`)
  try {
    const value: Ran = { answer: (await call.apply(provider, [...asCaller(args, userId), { userId }])) ?? null }
    return { value }
  } catch (error) {
    // A failure is read by its code, never by its class (the Errors lesson).
    const { code, message, retryAfterS } = error as { code?: string; message?: string; retryAfterS?: number }
    const value: Ran = { failure: { code: code ?? 'broken', message: message ?? String(error), retryAfterS } }
    return { value }
  }
})

/** What the page sent, with every `userId` in it, at any depth, made the caller's: the runner names the member
 * itself, so a call can never name another (a play kept in their part, say). */
function asCaller(args: readonly unknown[], userId: string): unknown[] {
  const named = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(named)
    if (typeof value !== 'object' || value === null) return value
    return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, key === 'userId' ? userId : named(one)]))
  }
  return args.map(named)
}
