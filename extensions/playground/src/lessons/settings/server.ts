// #region example
import { songstress } from 'songstress/server'
import { greetingOf } from './greeting'

// The button under the settings ("settings/actions"). Server code reads
// a member's own settings by naming them.
songstress.commands.register('settings-say', async (_input, { userId }) => {
  const read = <Value extends string | number | boolean>(key: string) =>
    songstress.settings.get<Value>(key, { userId })
  const said = greetingOf(await read<string>('greeting'),
    await read<number>('times'), await read<boolean>('loud'))
  await songstress.storage.set('lesson/settings', { said }, { userId })
  return { action: { type: 'toast', message: said } }
})
// #endregion
