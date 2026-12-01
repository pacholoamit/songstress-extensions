// Written by "pnpm manifest:playground" from each lesson's folder. Never edit it by hand.

import type { Lesson } from '../kit/types'
import { lesson as welcomeLesson } from './welcome/lesson'
import { Practice as welcomePractice } from './welcome/practice'
import { lesson as jsxLesson } from './jsx/lesson'
import { Practice as jsxPractice } from './jsx/practice'
import { lesson as stacksLesson } from './stacks/lesson'
import { Practice as stacksPractice } from './stacks/practice'
import { lesson as boxesLesson } from './boxes/lesson'
import { Practice as boxesPractice } from './boxes/practice'
import { lesson as tabsLesson } from './tabs/lesson'
import { Practice as tabsPractice } from './tabs/practice'
import { lesson as textLesson } from './text/lesson'
import { Practice as textPractice } from './text/practice'

/** Every written lesson, in course order. */
export const LESSONS: readonly Lesson[] = [
  { ...welcomeLesson, Practice: welcomePractice, sources: { 'example.tsx': null } },
  { ...jsxLesson, Practice: jsxPractice, sources: { 'example.tsx': null } },
  { ...stacksLesson, Practice: stacksPractice, sources: { 'example.tsx': null } },
  { ...boxesLesson, Practice: boxesPractice, sources: { 'example.tsx': null } },
  { ...tabsLesson, Practice: tabsPractice, sources: { 'example.tsx': null } },
  { ...textLesson, Practice: textPractice, sources: { 'example.tsx': null } },
]
