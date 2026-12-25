import { type CommandContext, type OverlayContext, songstress } from 'songstress/server'

/** Where the practice overlay was finished from: its Done, or its menu. */
export interface Finished {
  from: CommandContext['source'][]
}

// #region example
// Drawn in a box of its declared size, which the person moves; told the
// song playing as a status item is. 200 nodes at most.
export const practiceOverlay = ({ song, size }: OverlayContext) => ({
  children: [
    { type: 'text' as const, style: 'heading' as const,
      text: `${size.width} by ${size.height}` },
    { type: 'text' as const, tone: 'muted' as const,
      text: song ? `Playing ${song.title}` : 'Nothing told of the player' },
    { type: 'button' as const, title: 'Done',
      action: { type: 'invoke' as const, command: 'overlays-done' } },
  ],
})
songstress.ui.overlays.register('practice', practiceOverlay)

// Its Done, and Playground's item in the menu of its name chip.
songstress.commands.register('overlays-done', async (_input, {
  userId, source,
}) => {
  const was = await songstress.storage.get<Finished>('lesson/overlays',
    { userId })
  const from = [...new Set([...(was?.from ?? []), source])]
  await songstress.storage.set('lesson/overlays', { from }, { userId })
  return { action: { type: 'toast', message: 'Practice done' } }
})
// #endregion
