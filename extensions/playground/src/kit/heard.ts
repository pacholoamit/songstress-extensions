// What a lesson's own listeners heard. A lesson registers them at the top
// level of the client entry (its client.tsx), so they hear on every page of
// the app, not only while the lesson's page is shown, and everything is taken
// back when the extension is switched off. They keep what they hear in this
// app's memory alone, only while the lesson listens (it turns that on), and
// the lesson's page reads it; "Do it again" and Reset forget it with the
// lesson's rows.

import { createStore } from 'songstress/ui'
import { progress } from './progress'

/** The events kept, newest first. */
const MOST = 8

/** A lesson's memory of what its listeners heard: each event as they keep it. */
export function createHeard<Event>(lesson: string) {
  const heard = createStore({ listening: false, events: [] as readonly Event[] }, (set, get) => ({
    /** Starts or stops keeping what is heard. */
    listen(on: boolean) {
      set({ listening: on })
    },
    /** Keeps one event, while the lesson listens. */
    hear(event: Event) {
      if (get().listening) set({ events: [event, ...get().events].slice(0, MOST) })
    },
  }))
  // The lesson's rows forgotten (Do it again, Reset): what it heard goes too,
  // so nothing heard before meets a row again.
  progress.subscribe((now, was) => {
    if (was.met[lesson] && !now.met[lesson]) heard.setState({ events: [] })
  })
  return heard
}
