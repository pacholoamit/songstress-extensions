// #region example
import type { Action } from 'songstress/client'
import { Button, HStack } from 'songstress/ui'

const FRIENDS = ['Prince', 'Reyna', 'Edward', 'JC', 'Pach']

// The first question. Its command answers with the second, an input.
const pick: Action = {
  type: 'pick',
  title: 'Who is it for?',
  placeholder: 'A friend',
  items: FRIENDS.map((name) => ({ id: name, title: name, icon: 'person' })),
  command: 'asking-picked',
}

// The app keeps the file in the member's part of the files: the code is
// handed its name, never its bytes.
const upload: Action = {
  type: 'upload',
  title: 'A picture for them',
  accept: ['image'],
  folder: 'playground/asking',
  command: 'asking-uploaded',
}

// Nothing runs on no, or when the person closes it.
const forget: Action = {
  type: 'confirm',
  title: 'Forget the line?',
  confirm: 'Forget',
  destructive: true,
  action: { type: 'invoke', command: 'asking-forget' },
}

export function Example() {
  return (
    <HStack gap="small" wrap>
      <Button title="Write to a friend" icon="people" onPress={pick} />
      <Button title="Add a picture" emphasis="secondary" icon="image"
        onPress={upload} />
      <Button title="Forget it" emphasis="quiet" icon="trash"
        onPress={forget} />
    </HStack>
  )
}
// #endregion
