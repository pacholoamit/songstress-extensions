// #region example
import { songstress, type Action, type Notice } from 'songstress/client'
import { Button, HStack } from 'songstress/ui'

export type Tone = NonNullable<Notice['tone']>

// A notice stays until it is closed: a title, a message, a tone, and up to
// two buttons, each with an action.
export const notice = (tone: Tone): Action => ({
  type: 'notify',
  tone,
  title: 'A notice from Playground',
  message: 'It stays until you close it or press one of its buttons.',
  buttons: [
    { title: 'Answer it',
      action: { type: 'invoke', command: 'notices-answer', input: { tone } } },
    { title: 'Read about notices', action: { type: 'openUrl',
      url: 'https://songstress.app/docs/develop/interface#notices' } },
  ],
})

export function Example({ tone, onTold }: {
  tone: Tone
  // How Playground hears that code told one.
  onTold?: () => Action | undefined
}) {
  return (
    <HStack gap="small" wrap>
      <Button title="Send a notice" icon="notification"
        onPress={notice(tone)} />
      <Button title="Tell me from code" emphasis="secondary"
        onPress={async () => {
          // Ten an hour at most, and only while an app is open.
          await songstress.ui.notify({ tone, title: 'Told by code',
            message: 'ui.notify shows it in this app.' })
          return onTold?.()
        }} />
      <Button title="Toast" emphasis="quiet"
        onPress={{ type: 'toast', message: 'A toast goes by itself' }} />
      <Button title="Copy a line" emphasis="quiet"
        onPress={{ type: 'copy', text: 'songstress.ui.notify' }} />
      <Button title="Share" emphasis="quiet" onPress={{ type: 'share',
        title: 'Playground', url: 'https://songstress.app/docs/develop' }} />
    </HStack>
  )
}
// #endregion
