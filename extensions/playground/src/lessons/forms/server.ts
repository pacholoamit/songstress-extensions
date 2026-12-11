import { songstress } from 'songstress/server'
import type { Screen } from 'songstress/server'

// A form is a screen: sections of fields, and one button that hands what
// they hold to a command, by each field's name.
songstress.ui.pages.register('form', (): Screen => ({
  type: 'form',
  sections: [
    {
      title: 'A playlist',
      fields: [
        { type: 'text-field', name: 'name', label: 'Name', required: true },
        { type: 'picker', name: 'mood', label: 'Mood', value: 'calm',
          options: [{ value: 'calm', title: 'Calm' },
            { value: 'bright', title: 'Bright' }] },
        { type: 'date-picker', name: 'from', label: 'Starts on' },
      ],
    },
    {
      title: 'How it plays',
      footer: 'Nothing is made: the lesson shows what was sent.',
      fields: [
        { type: 'slider', name: 'songs', label: 'Songs', value: 20,
          minimum: 5, maximum: 50, step: 5 },
        { type: 'switch', name: 'shuffle', label: 'Shuffle', value: true },
        { type: 'checkbox', name: 'mine', label: 'Only for me' },
      ],
    },
  ],
  submit: { title: 'Send', command: 'form-done' },
}))

// The values arrive by name in context.values, and source is "form".
songstress.commands.register('form-done', async (_input, context) => {
  const { values = {}, source, userId } = context
  await songstress.storage.set('lesson/forms', { values, source }, { userId })
  // The page this form was opened over, if the server draws it, is told.
  await songstress.ui.refresh({ page: 'guide-lesson' }, { userId })
  return { action: { type: 'toast', message: 'Sent' } }
})
