import { songstress } from 'songstress/server'

/** What the live page and its command keep for the member: the page's
 * renders, and the server's posts. */
export interface Live {
  renders: number
  posts?: number
}

const KEY = 'lesson/live'
const read = async (userId: string): Promise<Live> =>
  (await songstress.storage.get<Live>(KEY, { userId })) ?? { renders: 0 }

// #region example
// Rendered when shown, once a command run from it ends, on a refresh
// action, a pull to refresh, and when code asks with ui.refresh. It counts
// its renders and shows the posts.
songstress.ui.pages.register('live', async ({ userId }) => {
  const was = await read(userId)
  const renders = was.renders + 1
  await songstress.storage.set(KEY, { ...was, renders }, { userId })
  return {
    type: 'detail',
    children: [
      { type: 'text', style: 'heading', text: `Renders so far: ${renders}` },
      { type: 'text', tone: 'muted', text: `Posts: ${was.posts ?? 0}` },
      { type: 'button', title: 'Draw it again',
        action: { type: 'refresh' } },
      { type: 'button', title: 'Post from here', emphasis: 'secondary',
        action: { type: 'invoke', command: 'live-post' } },
    ],
  }
})

// Keeps the count, then tells the member's open apps: a signal, never
// state, so what the page shows is read from the store.
songstress.commands.register('live-post', async (_input, { userId }) => {
  const was = await read(userId)
  const posts = (was.posts ?? 0) + 1
  await songstress.storage.set(KEY, { ...was, posts }, { userId })
  await songstress.ui.post({ posts }, { userId })
})
// #endregion
