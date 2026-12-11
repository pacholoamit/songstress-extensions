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
  // Playground's own helper, not the SDK's: one songstress.ui.refresh of
  // the guide's page if the app lacks redraws; "On the server" writes it out.
  await drawGuideInOlderApps(context)
  return {
    // What commands.execute resolves to, when code ran it.
    value: sum,
    // What the app does next, when a person's press ran it.
    action: { type: 'toast', message: `${input.a} + ${input.b} = ${sum}` },
  }
})
