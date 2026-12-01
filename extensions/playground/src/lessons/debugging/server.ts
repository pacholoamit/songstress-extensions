import { songstress } from 'songstress/server'

// A line in Playground's log on your server: `songstress dev` prints it,
// and an admin reads it in Manage ▸ Extensions ▸ Playground.
songstress.commands.register('debugging-write', () => {
  const at = new Date().toISOString()
  console.log(`A line from the Logs lesson, written at ${at}`)
  return { value: at }
})
