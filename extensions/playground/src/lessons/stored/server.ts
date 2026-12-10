import { songstress } from 'songstress/server'

// Server code changes one field of the member's note: storage.patch merges it
// into what is kept, so the note's other fields stay as the member left them.
// Every surface of theirs that reads the key draws it, with no message.
songstress.commands.register('stored-poke', async (_input, { userId }) => {
  const at = new Date().toISOString().slice(11, 19)
  const line = `Written by the server at ${at} UTC`
  await songstress.storage.patch('lesson/stored', { server: line }, { userId })
})
