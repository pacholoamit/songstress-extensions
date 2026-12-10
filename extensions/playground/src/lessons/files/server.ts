import { songstress } from 'songstress/server'

/** What the upload's command kept for the member: the names of the files the app kept. */
export interface Added {
  names: string[]
}

// #region example
// Run once the app kept the files: `files` says what each is, and
// `answer` holds their names.
songstress.commands.register('files-added', async (_input, {
  userId, files,
}) => {
  const names = (files ?? []).map((file) => file.name)
  await songstress.storage.set('lesson/files', { names }, { userId })
})
// #endregion
