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
import { lesson as checkLesson } from './check/lesson'
import { Practice as checkPractice } from './check/practice'
import { lesson as versionsLesson } from './versions/lesson'
import { Practice as versionsPractice } from './versions/practice'
import { lesson as devPackLesson } from './dev-pack/lesson'
import { Practice as devPackPractice } from './dev-pack/practice'
import { lesson as publishLesson } from './publish/lesson'
import { Practice as publishPractice } from './publish/practice'
import { lesson as agentsLesson } from './agents/lesson'
import { Practice as agentsPractice } from './agents/practice'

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
  { ...checkLesson, Practice: checkPractice, sources: { 'example.tsx': null } },
  { ...versionsLesson, Practice: versionsPractice, sources: { 'example.tsx': null } },
  { ...devPackLesson, Practice: devPackPractice, sources: { 'example.tsx': null } },
  { ...publishLesson, Practice: publishPractice, sources: { 'example.tsx': null } },
  { ...agentsLesson, Practice: agentsPractice, sources: { 'example.tsx': null } },
]
