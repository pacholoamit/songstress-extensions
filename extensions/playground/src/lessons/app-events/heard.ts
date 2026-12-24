// What the app's events lesson heard, in this app's memory, while the lesson
// listens: its listeners (client.ts) write it, its page (example.tsx) reads it.

import { createHeard } from '../../kit/heard'

export const heard = createHeard<{ hook: string; what: string }>('app-events')

/** Keeps what a hook told, in words, while the lesson listens. */
export const hear = (hook: string, what: string) => heard.getState().hear({ hook, what })
