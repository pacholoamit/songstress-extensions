import { songstress } from 'songstress/server'
import { greetingOf } from './greet'

// The part under test: greets the member with the server's welcome line
// (Playground's setting "welcome"), and keeps the greeting for them.
songstress.commands.register<{ name: string }>(
  'mock-host-greet',
  async (input, { userId }) => {
    const welcome = (await songstress.settings.get<string>('welcome')) ?? ''
    const text = greetingOf(welcome, input.name)
    await songstress.storage.set('lesson/mock-host', text, { userId })
    return { value: text }
  },
)
