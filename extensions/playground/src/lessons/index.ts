// Written by "pnpm manifest:playground" from each lesson's folder. Never edit it by hand.

import type { Lesson } from '../kit/types'
import { lesson as welcomeLesson } from './welcome/lesson'
import { Practice as welcomePractice } from './welcome/practice'
import { lesson as createLesson } from './create/lesson'
import { Practice as createPractice } from './create/practice'
import { lesson as manifestLesson } from './manifest/lesson'
import { Practice as manifestPractice } from './manifest/practice'
import { lesson as entriesLesson } from './entries/lesson'
import { Practice as entriesPractice } from './entries/practice'
import { lesson as permissionsLesson } from './permissions/lesson'
import { Practice as permissionsPractice } from './permissions/practice'
import { lesson as sandboxLesson } from './sandbox/lesson'
import { Practice as sandboxPractice } from './sandbox/practice'
import { lesson as errorsLesson } from './errors/lesson'
import { Practice as errorsPractice } from './errors/practice'
import { lesson as debuggingLesson } from './debugging/lesson'
import { Practice as debuggingPractice } from './debugging/practice'
import debuggingCode2 from './debugging/piece.json'

/** Every written lesson, in course order. */
export const LESSONS: readonly Lesson[] = [
  { ...welcomeLesson, Practice: welcomePractice, sources: { 'example.tsx': null } },
  { ...createLesson, Practice: createPractice, sources: { 'example.tsx': null } },
  { ...manifestLesson, Practice: manifestPractice, sources: { 'example.tsx': null } },
  { ...entriesLesson, Practice: entriesPractice, sources: { 'example.tsx': null } },
  { ...permissionsLesson, Practice: permissionsPractice, sources: { 'example.tsx': null } },
  { ...sandboxLesson, Practice: sandboxPractice, sources: { 'example.tsx': null, 'limits.tsx': null } },
  { ...errorsLesson, Practice: errorsPractice, sources: { 'example.tsx': null } },
  { ...debuggingLesson, Practice: debuggingPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(debuggingCode2, null, 2)}\n` } },
]
