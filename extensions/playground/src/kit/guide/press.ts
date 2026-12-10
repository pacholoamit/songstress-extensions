// The action of a live part's press that the guide's own command answers
// (guide-do): it meets the press's row for the member who pressed, then does
// what the press does (kit/types.ts `GuidePress`).

import type { Action } from 'songstress'

/** Runs guide-do for one press of a lesson's live part in the guide. */
export const guideDo = (lesson: string, press: string): Action => ({ type: 'invoke', command: 'guide-do', input: { lesson, press } })

