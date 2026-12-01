// Written by "pnpm manifest:playground" from each lesson's folder. Never edit it by hand.

import type { Lesson } from '../kit/types'
import { lesson as welcomeLesson } from './welcome/lesson'
import { Practice as welcomePractice } from './welcome/practice'
import { lesson as buttonsLesson } from './buttons/lesson'
import { Practice as buttonsPractice } from './buttons/practice'
import { lesson as togglesLesson } from './toggles/lesson'
import { Practice as togglesPractice } from './toggles/practice'
import { lesson as sliderLesson } from './slider/lesson'
import { Practice as sliderPractice } from './slider/practice'
import { lesson as choicesLesson } from './choices/lesson'
import { Practice as choicesPractice } from './choices/practice'

/** Every written lesson, in course order. */
export const LESSONS: readonly Lesson[] = [
  { ...welcomeLesson, Practice: welcomePractice, sources: { 'example.tsx': null } },
  { ...buttonsLesson, Practice: buttonsPractice, sources: { 'example.tsx': null } },
  { ...togglesLesson, Practice: togglesPractice, sources: { 'example.tsx': null } },
  { ...sliderLesson, Practice: sliderPractice, sources: { 'example.tsx': null } },
  { ...choicesLesson, Practice: choicesPractice, sources: { 'example.tsx': null } },
]
