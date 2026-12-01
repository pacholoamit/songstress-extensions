// Home's contents: a node a track ("3 of 9 done", its icon), each holding its
// lessons, a lesson checked once done. The track of the next lesson stands
// open. A search shows what it finds in their place.

import { Badge, Empty, Glyph, List, ListItem, Tree, TreeItem } from 'songstress/ui'
import { nextUnfinished, openLesson, search, trackOf, tracksWritten } from './catalog'
import type { Finished } from './progress'
import { doneLine, WORDS } from './words'

type Done = Readonly<Record<string, Finished>>

export function Contents({ done }: { done: Done }) {
  const next = nextUnfinished(done)
  return (
    <Tree key="contents">
      {tracksWritten().map(({ track, lessons }) => (
        <TreeItem
          key={`track-${track.id}`}
          id={`track-${track.id}`}
          title={track.title}
          subtitle={doneLine(lessons.filter((lesson) => done[lesson.id]).length, lessons.length)}
          leading={<Glyph name={track.icon} />}
          open={next?.track === track.id}
        >
          {lessons.map((lesson) => (
            <TreeItem
              key={lesson.id}
              id={lesson.id}
              title={lesson.title}
              leading={<Glyph name="check" tone={done[lesson.id] ? 'success' : 'muted'} />}
              onPress={openLesson(lesson)}
            />
          ))}
        </TreeItem>
      ))}
    </Tree>
  )
}

/** What a search finds: each lesson with its track, Done where done. */
export function Found({ query, done }: { query: string; done: Done }) {
  const found = search(query)
  if (found.length === 0) return <Empty key="found" title={WORDS.nothingFound} icon="search" />
  return (
    <List key="found">
      {found.map((lesson) => (
        <ListItem
          key={`found-${lesson.id}`}
          id={`found-${lesson.id}`}
          title={lesson.title}
          subtitle={trackOf(lesson).title}
          trailing={done[lesson.id] ? <Badge text={WORDS.done} tone="success" /> : undefined}
          onPress={openLesson(lesson)}
        />
      ))}
    </List>
  )
}
