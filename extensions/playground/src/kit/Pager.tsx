// The pager: back to the lesson before, on to the next (the next track's
// first, at a track's end), and Finish after the last. Next stands out once
// the lesson is done.

import { Button, HStack, Spacer } from 'songstress/ui'
import { neighbours, openHome, openLesson, type Place, trackOf } from './course'
import type { LessonData } from './types'
import { nextLine, WORDS } from './words'

export function Pager({ lesson, done, place = 'app' }: { lesson: LessonData; done: boolean; place?: Place }) {
  const { previous, next } = neighbours(lesson)
  const emphasis = done ? 'primary' : 'secondary'
  return (
    <HStack gap="small" align="center" wrap>
      {previous ? <Button key="previous" title={WORDS.previous} emphasis="quiet" onPress={openLesson(previous, place)} /> : null}
      <Spacer />
      {next ? (
        <Button
          key="next"
          title={next.track === lesson.track ? nextLine(next.title, true) : nextLine(trackOf(next).title, false)}
          emphasis={emphasis}
          onPress={openLesson(next, place)}
        />
      ) : (
        <Button key="next" title={WORDS.finish} emphasis={emphasis} onPress={openHome(place)} />
      )}
    </HStack>
  )
}
