// #region example
import type { TextBlock } from 'songstress'
import { Stack, Text } from 'songstress/ui'
import { jsx } from 'songstress/ui/jsx-runtime'

// A component is a function: its props in, a tree out.
function Greeting({ name }: { name: string }) {
  const who = name.trim()
  return <Text style="heading">{who ? `Hello, ${who}` : 'Hello'}</Text>
}

// A tree is data: a node written by hand stands beside elements.
const byHand: TextBlock = {
  type: 'text',
  text: 'A node written by hand, as a plain object',
  tone: 'muted',
}

// What each tag compiles to: a call of jsx() from songstress/ui.
const called = jsx(Text, {
  tone: 'muted',
  children: 'An element made by calling jsx()',
})

export function Example({ name }: { name: string }) {
  return (
    <Stack gap="small">
      <>
        <Greeting name={name} />
        {called}
      </>
      {byHand}
    </Stack>
  )
}
// #endregion
