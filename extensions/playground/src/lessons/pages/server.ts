import type { Block, RenderContext, Screen } from 'songstress'
import { songstress } from 'songstress/server'
import { kindScreen } from '../screens/kinds'
import { noteSeen } from './seen'

// #region example
// The page "screen" is declared with "render": "server", so its renderer is
// here. It is told who looks, in which app, and the params it was opened with.
songstress.ui.pages.register('screen', async (context) => {
  await noteSeen(context) // Kept for the lesson: what this render was told.
  const { kind = 'detail' } = context.params
  return kind === 'detail' ? told(context) : kindScreen(context)
})

// A detail screen: blocks, read from top to bottom.
function told({ params, client }: RenderContext): Screen {
  const lines = Object.entries(params)
    .map(([name, value]) => `${name}: ${value}`)
  const children: Block[] = [
    { type: 'text', style: 'heading', text: 'Opened with these params' },
    { type: 'text', style: 'code', text: lines.join('\n') || 'None' },
    { type: 'text', tone: 'muted',
      text: `Drawn by the server for ${client.platform}` },
    params.as === 'sheet'
      // A sheet closes by itself: the app draws its own way out.
      ? { type: 'text', tone: 'muted', text: 'Close this sheet to go back.' }
      : { type: 'button', title: 'Back to the lesson', action: {
        type: 'navigate',
        // The guide opens it with params.back: its own lesson page.
        to: { page: params.back ?? 'lesson',
          params: { lesson: params.lesson ?? 'pages' } },
      } },
  ]
  return { type: 'detail', children }
}
// #endregion
