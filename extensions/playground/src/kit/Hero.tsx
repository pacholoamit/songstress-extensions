// The top of Home, in one of three states: before the first lesson (what
// Playground is, and the first lesson), under way (how far, and the next
// lesson), and finished (the practice sprite, and the command that starts an
// extension of your own).

import { Box, Button, HStack, IconButton, Progress, Sprite, Stack, Text } from 'songstress/ui'
import { COURSE, nextUnfinished, openLesson, type Place, trackOf } from './course'
import type { Finished } from './met'
import { PLAYGROUND_DOCS, WORDS } from './words'

/** The practice sprite (assets/sprite.webp): a row of frames a move, 192 by 208 each. */
const SPRITE = { source: { asset: 'assets/sprite.webp' }, frameWidth: 192, frameHeight: 208 } as const
const WAVING = { row: 3, frames: 4, rate: 5.7 }
const IDLE = { row: 0, frames: 6, rate: 5.5 }

export function Hero({ done, place = 'app' }: { done: Readonly<Record<string, Finished>>; place?: Place }) {
  const count = COURSE.length
  const finished = COURSE.filter((lesson) => done[lesson.id]).length
  const next = nextUnfinished(done)
  if (!next) return <Finish />
  if (finished === 0) {
    return (
      <Box variant="card" key="hero">
        <Stack gap="medium">
          <Stack gap="small">
            <Text style="title">{WORDS.heroTitle}</Text>
            <Text>{place === 'guide' ? WORDS.guideHeroText(count) : WORDS.heroText(count)}</Text>
          </Stack>
          <HStack>
            <Button key="start" title={WORDS.startFirst} emphasis="primary" onPress={openLesson(next, place)} />
          </HStack>
        </Stack>
      </Box>
    )
  }
  return (
    <Box variant="card" key="hero">
      <HStack gap="large" align="center" wrap>
        <Progress key="progress" variant="ring" value={finished / count} label={`${finished} of ${count}`} />
        <Stack gap="xsmall" grow>
          <Text style="caption" tone="muted">
            {WORDS.next}
          </Text>
          <Text style="heading">{next.title}</Text>
          <Text style="caption" tone="muted">
            {trackOf(next).title}
          </Text>
        </Stack>
        <Button key="continue" title={WORDS.continue} emphasis="primary" onPress={openLesson(next, place)} />
      </HStack>
    </Box>
  )
}

/** Every lesson done. */
function Finish() {
  return (
    <Box variant="card" key="hero">
      <Stack gap="medium">
        <HStack gap="medium" align="center" wrap>
          <Sprite {...SPRITE} {...WAVING} loop={false} then={IDLE} size="medium" description={WORDS.spriteDescription} />
          <Stack gap="small" grow>
            <Text style="title">{WORDS.finishedTitle}</Text>
            <Text>{WORDS.finishedText}</Text>
          </Stack>
        </HStack>
        <HStack gap="small" align="center">
          <Text style="code" grow>
            {WORDS.createCommand}
          </Text>
          <IconButton key="copy-command" icon="copy" label={WORDS.copyCommand} onPress={{ type: 'copy', text: WORDS.createCommand }} />
        </HStack>
        <HStack>
          <Button key="docs" title={WORDS.openDocs} emphasis="primary" onPress={{ type: 'openUrl', url: PLAYGROUND_DOCS }} />
        </HStack>
      </Stack>
    </Box>
  )
}
