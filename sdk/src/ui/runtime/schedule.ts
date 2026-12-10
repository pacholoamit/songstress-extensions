import { MOUNT_INTERVAL } from '../protocol'
import { sandbox } from './globals'
import { options } from './preact'

// One timer serves every mount of a bundle (design 4.6). Preact asks for a
// render when a component becomes dirty (`debounceRendering`) and for its
// effects to be run when a commit leaves some (`requestAnimationFrame`); the
// runtime holds both and runs them at the next slot: state changes are
// coalesced into one render, at most one flush every 33 ms for the whole
// bundle, and in a flush every mount posts what it rendered before any
// effect runs. Preact's effect queue is never dropped: a queue left
// unflushed would hold back every later effect.

let pending: (() => void) | null = null
let effects: (() => void) | null = null
let timer: unknown = null
let lastFlush = -Infinity
let posts: () => void = () => undefined
/** While a one pass renders, a render Preact asks for is run by the pass. */
let holding = false

options.debounceRendering = (process) => {
  pending = process
  if (!holding) arm()
}
options.requestAnimationFrame = (flush) => {
  effects = flush
}

/** What a flush posts: every mount's newer tree, or its ack alone. */
export function onFlush(post: () => void): void {
  posts = post
}

/** Sets the timer for the next slot, if none is set: 33 ms after the last
 * flush, and never further off than that (a clock set back must not hold a
 * page still). */
export function arm(): void {
  if (timer !== null) return
  timer = sandbox.setTimeout(flush, Math.min(MOUNT_INTERVAL, Math.max(0, lastFlush + MOUNT_INTERVAL - Date.now())))
}

/** Runs the renders Preact asked for, at once. */
export function renderPending(): boolean {
  const process = pending
  pending = null
  if (!process) return false
  process()
  return true
}

/** Runs the effects Preact left, at once: after an unmount, so every clean-up
 * runs before its page is gone. */
export function runEffects(): void {
  const run = effects
  effects = null
  run?.()
}

/** Whether effects wait for a flush. */
export const effectsWaiting = (): boolean => effects !== null

function flush(): void {
  if (timer !== null) sandbox.clearTimeout(timer)
  timer = null
  lastFlush = Date.now()
  renderPending()
  posts()
  runEffects()
}

/** A flush now, not at the next slot: for `songstress/testing`, whose calls
 * resolve once what they changed is rendered and read. */
export function flushNow(): void {
  flush()
}

/** Runs `pass` with renders held for it: a one pass runs the renders it
 * needs itself, and any other mount's wait for the next slot. */
export function holdingRenders<Value>(pass: () => Value): Value {
  const was = holding
  holding = true
  try {
    return pass()
  } finally {
    holding = was
  }
}
