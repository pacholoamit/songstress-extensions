import { songstress } from 'songstress/server'

/** What the practice status item kept when it was tapped: the song it was told. */
export interface Tapped {
  song: string
}

// #region example
// Drawn in the player for the song playing, told it with listening.read and
// the member's yes, never while they listen privately. 24 characters at most.
songstress.ui.status.register('practice', ({ song }) => ({
  text: 'Practice',
  icon: 'sparkles',
  tone: 'info',
  tooltip: song ? `Told the song ${song.title}` : 'Told no song',
  action: { type: 'invoke', command: 'status-tap',
    input: { song: song?.title ?? 'none' } },
}))

// A tap keeps what it was told, and goes back to the lesson.
songstress.commands.register<Tapped>('status-tap', async (tapped, {
  userId,
}) => {
  await songstress.storage.set('lesson/status', tapped, { userId })
  return { action: { type: 'navigate',
    to: { page: 'lesson', params: { lesson: 'status' } } } }
})
// #endregion
