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

/** Every written lesson, in course order. */
export const LESSONS: readonly Lesson[] = [
  { ...welcomeLesson, Practice: welcomePractice, sources: { 'example.tsx': null } },
  { ...createLesson, Practice: createPractice, sources: { 'example.tsx': null } },
  { ...manifestLesson, Practice: manifestPractice, sources: { 'example.tsx': null } },
  { ...entriesLesson, Practice: entriesPractice, sources: { 'example.tsx': null } },
]
