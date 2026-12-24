import { createStore } from 'songstress/ui'

const MORE = ['All Blues', 'Flamenco Sketches', 'Naima', 'Alone Together']
const FIRST = ['So What', 'Blue in Green']

/** The most songs it holds. */
export const MOST = FIRST.length + MORE.length

// Made once, at the top of a module. It lives while the client entry runs,
// and every component that reads it, on any surface, agrees at once.
export const queue = createStore(
  { songs: FIRST, at: 0 },
  // Its actions: functions of set and get, kept beside the data.
  (set, get) => ({
    add: () => {
      const { songs } = get()
      set({ songs: [...songs, MORE[songs.length - FIRST.length] ?? ''] })
    },
    next: () => set({ at: (get().at + 1) % get().songs.length }),
  }),
)
