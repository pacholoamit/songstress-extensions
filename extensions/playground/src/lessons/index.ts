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
import { lesson as textInputLesson } from './text-input/lesson'
import { Practice as textInputPractice } from './text-input/practice'
import { lesson as datesLesson } from './dates/lesson'
import { Practice as datesPractice } from './dates/practice'
import { lesson as handlersLesson } from './handlers/lesson'
import { Practice as handlersPractice } from './handlers/practice'
import handlersCode2 from './handlers/piece.json'
import { lesson as formsLesson } from './forms/lesson'
import { Practice as formsPractice } from './forms/practice'
import formsCode2 from './forms/piece.json'
import { lesson as useStateLesson } from './use-state/lesson'
import { Practice as useStatePractice } from './use-state/practice'
import { lesson as effectsLesson } from './effects/lesson'
import { Practice as effectsPractice } from './effects/practice'
import { lesson as asyncLesson } from './async/lesson'
import { Practice as asyncPractice } from './async/practice'
import { lesson as storesLesson } from './stores/lesson'
import { Practice as storesPractice } from './stores/practice'

/** Every written lesson, in course order. */
export const LESSONS: readonly Lesson[] = [
  { ...welcomeLesson, Practice: welcomePractice, sources: { 'example.tsx': null } },
  { ...buttonsLesson, Practice: buttonsPractice, sources: { 'example.tsx': null } },
  { ...togglesLesson, Practice: togglesPractice, sources: { 'example.tsx': null } },
  { ...sliderLesson, Practice: sliderPractice, sources: { 'example.tsx': null } },
  { ...choicesLesson, Practice: choicesPractice, sources: { 'example.tsx': null } },
  { ...textInputLesson, Practice: textInputPractice, sources: { 'example.tsx': null } },
  { ...datesLesson, Practice: datesPractice, sources: { 'example.tsx': null } },
  { ...handlersLesson, Practice: handlersPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(handlersCode2, null, 2)}\n` } },
  { ...formsLesson, Practice: formsPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(formsCode2, null, 2)}\n` } },
  { ...useStateLesson, Practice: useStatePractice, sources: { 'example.tsx': null } },
  { ...effectsLesson, Practice: effectsPractice, sources: { 'example.tsx': null } },
  { ...asyncLesson, Practice: asyncPractice, sources: { 'example.tsx': null } },
  { ...storesLesson, Practice: storesPractice, sources: { 'example.tsx': null, 'store.ts': null } },
]
