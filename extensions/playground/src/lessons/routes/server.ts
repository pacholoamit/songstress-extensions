import { whereGranted } from '../../kit/guards'
// #region example
import { songstress } from 'songstress/server'

// GET /hello/:name, answered to a member signed in to the server. With no
// routes grant the register throws at once: Playground's whereGranted
// leaves it out, so the other lessons' server code still runs.
whereGranted('routes', () =>
  songstress.routes.register('hello', async (request) => {
    // The member the session names, never one the caller says.
    const { userId } = request
    const name = request.params.name ?? 'there'
    const key = 'lesson/routes'
    const was = await songstress.storage.get<{ times: number }>(key, { userId })
    const times = (was?.times ?? 0) + 1
    await songstress.storage.set(key, { name, times }, { userId })
    // A page the server draws (the guide's) shows it when told.
    await songstress.ui.refresh({ page: 'guide-lesson' }, { userId })
    // JSON, and nothing else. Left out, the status is 200.
    return { body: { hello: name, times } }
  }))
// #endregion

// GET /progress: the lessons the member finished, for their own programs and
// for Songstress's tests of Playground. The course keeps them under the key
// "progress" (src/kit/progress.ts).
whereGranted('routes', () => songstress.routes.register('progress', async ({ userId }) => {
  const kept = await songstress.storage.get<{ done?: Record<string, unknown> }>('progress', { userId })
  return { body: { done: Object.keys(kept?.done ?? {}) } }
}))
