import { songstress } from 'songstress/server'
import { drawGuideInOlderApps } from '../../kit/guide/drawn'

interface Pair {
  a: number
  b: number
}

// Declared with "run": "server", so its handler is in the server entry.
songstress.commands.register<Pair>('commands-add', async (input, context) => {
  const sum = input.a + input.b
  // Kept for the member who ran it, with how they ran it.
  await songstress.storage.set(
    'lesson/commands',
    { sum, source: context.source },
    { userId: context.userId },
  )
  // Playground's guide shows it on a page the server draws, which an app
  // older than API 0.1.17 draws again only when told.
  await drawGuideInOlderApps(context)
  return {
    // What commands.execute resolves to, when code ran it.
    value: sum,
    // What the app does next, when a person's press ran it.
    action: { type: 'toast', message: `${input.a} + ${input.b} = ${sum}` },
  }
})
