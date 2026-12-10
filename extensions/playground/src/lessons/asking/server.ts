import { songstress } from 'songstress/server'

/** What the questions left: the line and who it is for, a picture, or that
 * the line was forgotten. */
export interface Asked {
  to?: string
  said?: string
  source?: string
  picture?: string
  forgotten?: boolean
}

const KEY = 'lesson/asking'

// #region example
// The pick's answer is the id chosen. One more question may follow: two in
// a row is the most, and a third would be no action at all.
songstress.commands.register('asking-picked', (_input, { answer }) => ({
  action: {
    type: 'input',
    title: `A line for ${String(answer)}`,
    placeholder: 'See you soon',
    maxLength: 80,
    required: true,
    submit: 'Send',
    command: 'asking-said',
    input: { to: answer },
  },
}))

// The input's answer is the text; the source says which question asked.
songstress.commands.register<{ to: string }>('asking-said', async (input, {
  userId, source, answer,
}) => {
  const line = { to: input.to, said: answer, source }
  await songstress.storage.set(KEY, line, { userId })
  return { action: { type: 'toast', message: `Sent to ${input.to}` } }
})

// A confirm hands its action on only after a yes.
songstress.commands.register('asking-forget', async (_input, { userId }) => {
  await songstress.storage.set(KEY, { forgotten: true }, { userId })
})

// An upload's answer holds the names of the files kept.
songstress.commands.register('asking-uploaded', async (_input, {
  userId, answer,
}) => {
  const was = (await songstress.storage.get<Asked>(KEY, { userId })) ?? {}
  const picture = [answer].flat()[0]
  await songstress.storage.set(KEY, { ...was, picture }, { userId })
})
// #endregion
