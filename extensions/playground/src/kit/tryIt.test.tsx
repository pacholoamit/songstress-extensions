import { mount } from 'songstress/testing'
import { Box, Switch, Text } from 'songstress/ui'
import { expect, it } from 'vitest'
import { named, nodesOf } from './tree'
import { TryIt } from './TryIt'

// "Try it" sets the example in a card, its knobs and the line they set under
// it; an example that draws a card itself stands plain, so no card holds a card.

it('sets the example in a card, the knobs and what they set under it', async () => {
  const page = await mount(
    <TryIt knobs={<Switch label="Busy" value={false} onChange={() => undefined} />} line="<Button busy />">
      <Text>The example</Text>
    </TryIt>,
  )
  expect(named(page.tree, 'example')).toMatchObject({ type: 'box', variant: 'card', children: [{ type: 'text', text: 'The example' }] })
  expect(named(page.tree, 'Busy')).toBeDefined()
  expect(nodesOf(page.tree).some((node) => node.type === 'text' && node.text === 'As set now: <Button busy />')).toBe(true)
  await page.unmount()
})

it('stands a plain example in no card, so one that draws a card is not a card in a card', async () => {
  const page = await mount(
    <TryIt plain>
      <Box variant="card">
        <Text>A card of the example's own</Text>
      </Box>
    </TryIt>,
  )
  expect(named(page.tree, 'example')).toMatchObject({ type: 'box', variant: 'plain' })
  expect(nodesOf(page.tree).filter((node) => node.type === 'box' && node.variant === 'card')).toHaveLength(1)
  await page.unmount()
})
