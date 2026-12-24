import { songstress } from 'songstress/server'

/** What the view's button kept: how many times it told Playground. */
export interface Pinged {
  pings: number
}

// Run by the view's code with commands.execute, as client code runs one:
// it keeps the count for the lesson, and answers it to the view.
songstress.commands.register('views-ping', async (_input, { userId }) => {
  const was = await songstress.storage.get<Pinged>('lesson/views', { userId })
  const pings = (was?.pings ?? 0) + 1
  await songstress.storage.set('lesson/views', { pings }, { userId })
  return { value: pings }
})
