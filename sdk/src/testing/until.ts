// A wait on a target's own word, never a clock: what `Mounted.until` and
// `OpenedView.until` resolve on (API 0.1.18).

import type { Disposable } from '../api/index'

/** What a wait listens to: the target's changes, and its going. */
export interface Watched {
  subscribe(changed: () => void): Disposable
  /** Tells `went` once the target goes (unmounted, closed); at once when it has gone already. */
  gone(went: () => void): Disposable
}

/** Settles once `seen` holds: at once when it holds now, else at the first change after which it does. Refused with
 * what `seen` throws, or with `goneWords` when the target goes first. */
export function waitFor(seen: () => boolean, watched: Watched, goneWords: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const held: Disposable[] = []
    let settled = false
    const settle = (done: () => void) => {
      if (settled) return
      settled = true
      for (const one of held) one.dispose()
      done()
    }
    const look = () => {
      try {
        if (seen()) settle(resolve)
      } catch (error) {
        settle(() => reject(error))
      }
    }
    look()
    if (settled) return
    held.push(watched.subscribe(look))
    held.push(watched.gone(() => settle(() => reject(new Error(goneWords)))))
    // Gone already: told at once, before its Disposable was held.
    if (settled) for (const one of held) one.dispose()
  })
}

/** A set of listeners told once, as a `Watched`'s `gone`: at once for one added after. */
export function goneSet(): { gone: Watched['gone']; went(): void } {
  const waiting = new Set<() => void>()
  let over = false
  return {
    gone(went) {
      if (over) {
        went()
        return { dispose() {} }
      }
      waiting.add(went)
      return { dispose: () => void waiting.delete(went) }
    },
    went() {
      over = true
      for (const went of [...waiting]) went()
      waiting.clear()
    },
  }
}
