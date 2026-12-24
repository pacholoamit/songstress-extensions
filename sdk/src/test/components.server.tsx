/** @jsxImportSource songstress/ui/server */
// The conformance page of design section 9, as a server entry: twelve
// components in one page, rendered in one pass by the server's engine. Built
// as `songstress build` builds a server entry into
// testdata/components.server.generated.js (src/test/fixtures.ts), which the
// Go engine's TestTheComponentRuntimeRunsHere loads, renders, and checks: the
// tree, that no effect ran, and that components nest 32 deep. Its pages:
// `components` (the page), `effects` (how many effects ran: none may) and
// `deep` (`params.depth` levels of a component around a box).

import { songstress } from 'songstress/server'
import { Badge, Box, Button, HStack, List, ListItem, Progress, Section, Select, Slider, Stack, Switch, Text, useEffect, useMemo, useState, type UiNode } from 'songstress/ui'
import type { Action } from 'songstress'

const PRESETS = [15, 30, 45, 60]
const run = (command: string, input?: unknown): Action => (input === undefined ? { type: 'invoke', command } : { type: 'invoke', command, input })
let effectsRan = 0

function SleepTimer({ minutes, left, history }: { minutes: number; left: number | null; history: { minutes: number; at: string }[] }) {
  const [fade] = useState('gentle')
  useEffect(() => {
    effectsRan += 1
  })
  const total = minutes * 60
  const label = useMemo(() => (left === null ? 'Off' : `${Math.ceil(left / 60)} min left`), [left])
  return (
    <Stack gap="large" padding="medium">
      <HStack gap="small" align="center" justify="between">
        <Text style="title">Sleep timer</Text>
        <Badge tone={left === null ? 'muted' : 'accent'}>{label}</Badge>
      </HStack>
      {left !== null && <Progress value={1 - left / total} label="Time gone" />}
      <Section title="Stop the music in">
        <Slider label="Minutes" value={minutes} minimum={5} maximum={120} step={5} onChange={run('minutes')} />
        <HStack gap="small">
          {PRESETS.map((preset) => (
            <Button key={preset} title={`${preset} min`} emphasis={preset === minutes ? 'primary' : 'secondary'} onPress={run('minutes', { value: preset })} />
          ))}
        </HStack>
        <Switch label="Wait for the song to end" value={false} onChange={run('end-of-song')} />
        <Select label="Fade" value={fade} options={[{ value: 'none', title: 'None' }, { value: 'gentle', title: 'Gentle' }, { value: 'long', title: 'Long' }]} onChange={run('fade')} />
      </Section>
      <Box variant="inset">
        <Button title={left === null ? 'Start' : 'Start again'} icon="timer" emphasis="primary" onPress={run('start')} />
      </Box>
      <List title="Lately">
        {history.map((entry) => (
          <ListItem key={entry.at} id={entry.at} title={`${entry.minutes} minutes`} subtitle={entry.at.slice(0, 10)} icon="history" onPress={run('minutes', { value: entry.minutes })} />
        ))}
      </List>
    </Stack>
  )
}

/** `depth` levels, each a component of the author's around a box. */
function Nested({ depth }: { depth: number }): UiNode {
  return depth === 0 ? <Text>the bottom</Text> : <Box><Nested depth={depth - 1} /></Box>
}

songstress.ui.pages.register('components', async (context) => {
  // A renderer awaits what it needs before it answers, as storage.get would.
  const info = await songstress.host.info()
  const history = [
    { minutes: 30, at: '2026-11-20T22:00:00Z' },
    { minutes: 45, at: '2026-11-21T22:30:00Z' },
  ]
  const minutes = Number(context.params.minutes ?? 30)
  const left = context.params.left === undefined ? null : Number(context.params.left)
  return info.side === 'server' ? <SleepTimer minutes={minutes} left={left} history={history} /> : <Text>not the server</Text>
})

songstress.ui.pages.register('effects', () => ({ type: 'detail', children: [{ type: 'text', text: `effects ${effectsRan}` }] }))

songstress.ui.pages.register('deep', (context) => <Nested depth={Number(context.params.depth ?? 1)} />)
