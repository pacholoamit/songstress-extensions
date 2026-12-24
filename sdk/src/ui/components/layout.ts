import { blocks, component, host, own, slot } from '../runtime/element'
import type { BoxProps, CollapsibleProps, DividerProps, GridProps, SectionProps, SpacerProps, StackProps, TabProps, TabsProps } from './types'

// The layout components: each emits one node, its props the node's (design
// section 2.1). A component's JSX `key` is its node's `key`.

/**
 * Blocks under one another: a `stack` node.
 * @example
 * ```tsx
 * import { Stack, Text } from 'songstress/ui'
 *
 * const header = (
 *   <Stack gap="xsmall">
 *     <Text style="heading">Played lately</Text>
 *     <Text tone="muted">12 songs this week</Text>
 *   </Stack>
 * )
 * ```
 */
export const Stack = component<StackProps>((props) => host('stack', own(props), blocks(props.children)))

/**
 * Blocks beside one another, going on to a new line when they do not fit
 * (`wrap`): a `stack` node with `direction: "horizontal"`.
 * @example
 * ```tsx
 * import { Badge, Glyph, HStack, Spacer, Text } from 'songstress/ui'
 *
 * const row = (
 *   <HStack gap="small" align="center">
 *     <Glyph name="headphones" />
 *     <Text>Listening now</Text>
 *     <Spacer />
 *     <Badge tone="accent">Live</Badge>
 *   </HStack>
 * )
 * ```
 */
export const HStack = component<StackProps>((props) => host('stack', { ...own(props), direction: 'horizontal' }, blocks(props.children)))

/**
 * Blocks in columns: a `grid` node.
 * @example
 * ```tsx
 * import { Box, Grid, Text } from 'songstress/ui'
 *
 * const totals = (
 *   <Grid columns={2} gap="small">
 *     <Box variant="card"><Text style="label">Plays</Text><Text style="title">42</Text></Box>
 *     <Box variant="card"><Text style="label">Hours</Text><Text style="title">3</Text></Box>
 *   </Grid>
 * )
 * ```
 */
export const Grid = component<GridProps>((props) => host('grid', own(props), blocks(props.children)))

/**
 * A surface around blocks: a `box` node, `plain`, the app's `card`, or a
 * quiet `inset`.
 * @example
 * ```tsx
 * import { Box, Text } from 'songstress/ui'
 *
 * const week = (
 *   <Box variant="card" padding="medium" gap="xsmall">
 *     <Text style="label">This week</Text>
 *     <Text style="title">42 plays</Text>
 *   </Box>
 * )
 * ```
 */
export const Box = component<BoxProps>((props) => host('box', own(props), blocks(props.children)))

/**
 * Blocks under a heading: a `section` node.
 * @example
 * ```tsx
 * import { Section, Text } from 'songstress/ui'
 *
 * const today = (
 *   <Section title="Today" footer="Counted on this device.">
 *     <Text>3 songs started</Text>
 *   </Section>
 * )
 * ```
 */
export const Section = component<SectionProps>((props) => host('section', own(props), blocks(props.children)))

/**
 * Room between blocks: a `spacer` node.
 * @example
 * ```tsx
 * import { HStack, Spacer, Text } from 'songstress/ui'
 *
 * // In an HStack, a Spacer takes the room left: the count goes to the far end.
 * const line = (
 *   <HStack>
 *     <Text>So What</Text>
 *     <Spacer />
 *     <Text tone="muted">12 plays</Text>
 *   </HStack>
 * )
 * ```
 */
export const Spacer = component<SpacerProps>((props) => host('spacer', own(props)))

/**
 * A line between blocks: a `divider` node.
 * @example
 * ```tsx
 * import { Divider, Stack, Text } from 'songstress/ui'
 *
 * const parts = (
 *   <Stack gap="small">
 *     <Text>This week</Text>
 *     <Divider />
 *     <Text>Last week</Text>
 *   </Stack>
 * )
 * ```
 */
export const Divider = component<DividerProps>((props) => host('divider', own(props)))

/**
 * Blocks a tap opens and closes: a `collapsible` node. With `onChange`, it
 * is open exactly when `open` says.
 * @example
 * ```tsx
 * import { Collapsible, Text, useState } from 'songstress/ui'
 *
 * function Credits() {
 *   const [open, setOpen] = useState(false)
 *   return (
 *     <Collapsible title="Credits" open={open} onChange={setOpen}>
 *       <Text>Recorded in one take.</Text>
 *     </Collapsible>
 *   )
 * }
 * ```
 */
export const Collapsible = component<CollapsibleProps>((props) => host('collapsible', own(props), blocks(props.children)))

/**
 * One of several groups of blocks, under a switcher: a `tabs` node, its
 * tabs its `Tab` children.
 * @example
 * ```tsx
 * import { Tab, Tabs, Text, useState } from 'songstress/ui'
 *
 * function Totals() {
 *   const [tab, setTab] = useState('week')
 *   return (
 *     <Tabs value={tab} onSelect={setTab}>
 *       <Tab id="week" title="This week"><Text>42 plays</Text></Tab>
 *       <Tab id="year" title="This year"><Text>1,204 plays</Text></Tab>
 *     </Tabs>
 *   )
 * }
 * ```
 */
export const Tabs = component<TabsProps>((props) => host('tabs', own(props), slot('tabs', props.children ?? [])))

/**
 * One tab of a `Tabs`: its id, its title on the switcher, and its blocks.
 * @example
 * ```tsx
 * import { Tab, Tabs, Text } from 'songstress/ui'
 *
 * const totals = (
 *   <Tabs>
 *     <Tab id="week" title="This week" icon="calendar"><Text>42 plays</Text></Tab>
 *     <Tab id="year" title="This year"><Text>1,204 plays</Text></Tab>
 *   </Tabs>
 * )
 * ```
 */
export const Tab = component<TabProps>((props) => host('$', own(props), blocks(props.children)))
