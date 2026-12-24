// Home's contents: a node a track ("3 of 9 done", its icon), each holding its
// lessons, a lesson checked once done. The track of the next lesson stands
// open. A search shows what it finds in their place.

import { Badge, Empty, Glyph, List, ListItem, Tree, TreeItem } from 'songstress/ui'
import { nextUnfinished, openLesson, type Place, search, trackOf, tracksWritten } from './course'
import type { Finished } from './met'
import { doneLine, WORDS } from './words'

type Done = Readonly<Record<string, Finished>>

/** What the contents and a search are drawn from: what is done, and whose pages a lesson opens in. */
interface ContentsProps {
  readonly done: Done
  readonly place?: Place
}

export function Contents({ done, place = 'app' }: ContentsProps) {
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
              onPress={openLesson(lesson, place)}
            />
          ))}
        </TreeItem>
      ))}
    </Tree>
  )
}

/** What a search finds: each lesson with its track, Done where done. */
export function Found({ query, done, place = 'app' }: ContentsProps & { readonly query: string }) {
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
          onPress={openLesson(lesson, place)}
        />
      ))}
    </List>
  )
}
