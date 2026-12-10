import { songstress } from 'songstress/server'

interface Switched {
  knob: string
  value: boolean
}

// Run by the switch's action: what the switch now holds is input.value.
songstress.commands.register<Switched>('handlers-echo', async (input, ctx) => {
  const kept = { loud: input.value, input }
  await songstress.storage.set('lesson/handlers', kept, { userId: ctx.userId })
  // A command may answer an action of its own, for the app to carry out.
  return { action: { type: 'toast', message: input.value ? 'Loud' : 'Quiet' } }
})
