// The server entry of a small extension of its own, for this lesson's test
// alone: Playground never runs it.

// #region example
import { songstress } from 'songstress/server'

// It never runs for a member whose account is empty, so it asks for none.
songstress.commands.register('sync', async (_input, { userId }) => {
  const account = await songstress.settings.get<string>('account',
    { userId })
  return { value: `Synced as ${account}` }
})
// #endregion
