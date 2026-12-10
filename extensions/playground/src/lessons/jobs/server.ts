import { songstress } from 'songstress/server'
import { whereGranted } from '../../kit/guards'

const KEY = 'lesson/jobs'
const SLICES = 3

// One run is one slice: do a part, keep your place, and ask to go on.
// Without the admin's jobs grant the register throws at once: whereGranted
// (Playground's) leaves it out, so the other lessons' code still runs.
whereGranted('jobs', () =>
  songstress.jobs.register('jobs-practice', async (run) => {
    const userId = run.userId
    if (!userId) return
    const kept = await songstress.storage.get<{ slice: number }>(KEY,
      { userId })
    const slice = (kept?.slice ?? 0) + 1
    // Tells Activity how far the run is.
    run.progress(slice, SLICES, `Slice ${slice} of ${SLICES}`)
    await songstress.storage.set(KEY, { slice }, { userId })
    // The next slice in two seconds, with the same input, for the same member.
    if (slice < SLICES) run.again('2s')
  }))

// Started for the member who pressed: the run is theirs in Activity.
songstress.commands.register('jobs-start', async (_input, { userId }) => {
  await songstress.storage.set(KEY, { slice: 0 }, { userId })
  const runId = await songstress.jobs.start('jobs-practice', undefined, {
    userId,
  })
  // One run at a time: while another member's runs, a start is answered
  // with that run's id. Whose run it is, in the extension's own part.
  const going = await songstress.storage.get<{ runId: string; userId: string }>(
    KEY)
  if (going?.runId === runId && going.userId !== userId) {
    await songstress.storage.set(KEY, { slice: 0, ahead: true }, { userId })
    return { action: { type: 'toast', message: 'Another run is ahead' } }
  }
  await songstress.storage.set(KEY, { runId, userId })
  return { action: { type: 'toast', message: 'Started' } }
})
