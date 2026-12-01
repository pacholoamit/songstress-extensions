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
import { lesson as glyphsLesson } from './glyphs/lesson'
import { Practice as glyphsPractice } from './glyphs/practice'
import { lesson as imagesLesson } from './images/lesson'
import { Practice as imagesPractice } from './images/practice'
import imagesCode1 from './images/piece.json'
import { lesson as spritesLesson } from './sprites/lesson'
import { Practice as spritesPractice } from './sprites/practice'
import { lesson as feedbackLesson } from './feedback/lesson'
import { Practice as feedbackPractice } from './feedback/practice'
import { lesson as listsLesson } from './lists/lesson'
import { Practice as listsPractice } from './lists/practice'
import { lesson as tablesLesson } from './tables/lesson'
import { Practice as tablesPractice } from './tables/practice'
import { lesson as treesLesson } from './trees/lesson'
import { Practice as treesPractice } from './trees/practice'
import { lesson as shelvesLesson } from './shelves/lesson'
import { Practice as shelvesPractice } from './shelves/practice'
import { lesson as libraryItemsLesson } from './library-items/lesson'
import { Practice as libraryItemsPractice } from './library-items/practice'
import libraryItemsCode1 from './library-items/piece.json'

/** Every written lesson, in course order. */
export const LESSONS: readonly Lesson[] = [
  { ...welcomeLesson, Practice: welcomePractice, sources: { 'example.tsx': null } },
  { ...jsxLesson, Practice: jsxPractice, sources: { 'example.tsx': null } },
  { ...stacksLesson, Practice: stacksPractice, sources: { 'example.tsx': null } },
  { ...boxesLesson, Practice: boxesPractice, sources: { 'example.tsx': null } },
  { ...tabsLesson, Practice: tabsPractice, sources: { 'example.tsx': null } },
  { ...textLesson, Practice: textPractice, sources: { 'example.tsx': null } },
  { ...glyphsLesson, Practice: glyphsPractice, sources: { 'example.tsx': null } },
  { ...imagesLesson, Practice: imagesPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(imagesCode1, null, 2)}\n` } },
  { ...spritesLesson, Practice: spritesPractice, sources: { 'example.tsx': null } },
  { ...feedbackLesson, Practice: feedbackPractice, sources: { 'example.tsx': null } },
  { ...listsLesson, Practice: listsPractice, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...tablesLesson, Practice: tablesPractice, sources: { 'example.tsx': null } },
  { ...treesLesson, Practice: treesPractice, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...shelvesLesson, Practice: shelvesPractice, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...libraryItemsLesson, Practice: libraryItemsPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(libraryItemsCode1, null, 2)}\n` } },
]
