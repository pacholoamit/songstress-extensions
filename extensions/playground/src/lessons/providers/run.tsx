// What the Providers lessons share in the app: running a practice provider in
// place (the command provider-run, on the server), drawing what it answered,
// and the switch that lets the practice source answer the member for real.

import { songstress } from 'songstress/client'
import { Callout, Stack, Switch, Text, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import type { InPlace, Ran } from './server'

/** Runs one method of a practice part in place, as the member: what it answered, or the failure it threw. */
export async function runInPlace(part: string, method: string, ...args: unknown[]): Promise<Ran> {
  const input: InPlace = { part, method, args }
  return (await songstress.commands.execute<Ran>('provider-run', input)) ?? { answer: null }
}

/** The answer as the server is handed it, two spaces deep, cut to what a code block holds. */
export const asJson = (value: unknown) => (JSON.stringify(value, null, 2) ?? 'nothing').slice(0, 2000)

/** What a run answered: a line in words, then the answer itself as JSON. */
export function Answer({ ran, said }: { ran: Ran; said: (answer: unknown) => string }) {
  if ('failure' in ran) {
    const { code, retryAfterS } = ran.failure
    return (
      <Text key="failed" tone="warning">
        {retryAfterS === undefined ? `Failed: ${code}` : `Failed: ${code}, again in ${retryAfterS} seconds`}
      </Text>
    )
  }
  return (
    <Stack key="answered" gap="xsmall">
      <Text style="heading">{said(ran.answer)}</Text>
      <Text style="code">{asJson(ran.answer)}</Text>
    </Stack>
  )
}

/** Whether the member turned a lesson's practice source on for real: kept in their part under the lesson's key,
 * read by the source on the server each time it is asked, forgotten with the lesson (Do it again, Reset). */
export function useTurnedOn(lesson: string) {
  const [kept, keep] = useStored<{ on?: boolean } | null>(scratchKey(lesson), null)
  return [kept?.on === true, (on: boolean) => keep({ on })] as const
}

/** The switch, and while it is on, what it changes, said where the member reads it. */
export function TurnOn({ lesson, label, text }: { lesson: string; label: string; text: string }) {
  const [on, turn] = useTurnedOn(lesson)
  return (
    <Stack gap="small">
      <Switch label={label} value={on} onChange={turn} />
      {on ? <Callout key="on" tone="info" title="On for you" text={text} /> : null}
    </Stack>
  )
}
