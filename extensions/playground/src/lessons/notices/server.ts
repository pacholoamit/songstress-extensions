import { songstress } from 'songstress/server'

// #region example
// The notice's first button runs this command, as a press's action does.
songstress.commands.register<{ tone: string }>('notices-answer', async (input, {
  userId, source,
}) => {
  const answered = { tone: input.tone, source }
  await songstress.storage.set('lesson/notices', answered, { userId })
  // A notice's button draws no page again: a page the server draws (the
  // guide's) is told.
  await songstress.ui.refresh({ page: 'guide-lesson' }, { userId })
  return { action: { type: 'toast', message: 'Answered' } }
})
// #endregion
