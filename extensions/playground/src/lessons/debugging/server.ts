import { songstress } from 'songstress/server'

// A line in Playground's log, beside those of its client code, each of
// them marked with its app: `songstress dev` prints them all, and an admin
// reads them in Manage ▸ Extensions ▸ Playground ▸ Show its log.
songstress.commands.register('debugging-write', () => {
  const at = new Date().toISOString()
  console.log(`A line from the Logs lesson, written at ${at}`)
  return { value: at }
})
