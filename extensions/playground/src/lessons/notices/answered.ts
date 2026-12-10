// What the notice's "Answer it" kept for the member (the command
// notices-answer), as both live parts say it: the app's and the guide's.

import type { Tone } from './example'

/** The notice answered last: its tone, and what ran the command. */
export interface Answered {
  tone: Tone
  source: string
}

/** "Answered an info notice, by an action". */
export const answeredLine = (answered: Answered | null | undefined) =>
  answered ? `Answered ${/^[aeiou]/.test(answered.tone) ? 'an' : 'a'} ${answered.tone} notice, by an ${answered.source}` : 'No notice answered yet'
