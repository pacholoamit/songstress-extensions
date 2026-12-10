// #region example
import { songstress } from 'songstress/server'

const TOKEN = 'lesson/secrets'

// A token your code is given (a sign-in's, say) is kept sealed with
// secrets.set: no app ever reads it, and it is the member's alone.
songstress.commands.register('secrets-keep', async (_input, { userId }) => {
  const token = `practice-${Date.now().toString(36)}`
  await songstress.secrets.set(TOKEN, token, { userId })
})

// What the page is told: lengths, never a secret.
songstress.commands.register('secrets-ask', async (_input, { userId }) => {
  const token = await songstress.secrets.get(TOKEN, { userId })
  // A setting of type "secret" is read on the server alone.
  const typed = await songstress.settings.get<string>('practiceSecret', {
    userId,
  })
  return { value: { token: token?.length ?? 0, setting: typed?.length ?? 0 } }
})

songstress.commands.register('secrets-forget', async (_input, { userId }) => {
  await songstress.secrets.delete(TOKEN, { userId })
})
// #endregion
