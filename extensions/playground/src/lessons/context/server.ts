import { songstress } from 'songstress/server'

// #region example
// The page the practice entry opens. The entry shows only while its
// condition holds; the renderer keeps, for the lesson, where it was drawn.
songstress.ui.pages.register('practice', async ({ userId, client }) => {
  const opened = { platform: client.platform }
  await songstress.storage.set('lesson/context', opened, { userId })
  return {
    type: 'detail',
    children: [
      { type: 'text', style: 'heading', text: 'Shown by a condition' },
      { type: 'text', text: 'Its entry says "when": "ctx.practice". Turn the'
        + ' key off in the lesson, and the entry goes at once.' },
      { type: 'button', title: 'Back to the lesson', action: {
        type: 'navigate',
        to: { page: 'lesson', params: { lesson: 'context' } },
      } },
    ],
  }
})
// #endregion
