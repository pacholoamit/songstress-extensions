// #region example
import type { Action } from 'songstress/client'
import { Button, HStack, Stack, Text, useState } from 'songstress/ui'

// Runs what the sandbox leaves out, and says what came back.
async function attempt(run: () => unknown): Promise<string> {
  try {
    return `It ran here, and answered ${String(await run())}.`
  } catch (error) {
    return `It threw ${String(error)}`
  }
}

// Reaches for what the sandbox may leave out, by its name.
function global(name: string) {
  const found: unknown = Reflect.get(globalThis, name)
  if (typeof found !== 'function') throw new ReferenceError(`no ${name}`)
  return found
}
const TRIES = {
  // No code is made from text: eval and new Function are left out.
  eval: () => global('eval')('1 + 1'),
  // The network is the host's: a request goes by songstress.net.fetch.
  fetch: () => global('fetch')('https://example.invalid/'),
}
export type Tried = keyof typeof TRIES

type Props = { onTried?: (tried: Tried) => Action | undefined }
export function Example({ onTried }: Props) {
  const [said, setSaid] = useState<Partial<Record<Tried, string>>>({})
  const press = (tried: Tried) => async () => {
    const answer = await attempt(TRIES[tried])
    setSaid((was) => ({ ...was, [tried]: answer }))
    return onTried?.(tried)
  }
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        <Button title="Try eval" icon="edit" onPress={press('eval')} />
        <Button title="Try fetch" icon="globe" onPress={press('fetch')} />
      </HStack>
      {said.eval ? <Text style="code">{`eval: ${said.eval}`}</Text> : null}
      {said.fetch ? <Text style="code">{`fetch: ${said.fetch}`}</Text> : null}
    </Stack>
  )
}
// #endregion
