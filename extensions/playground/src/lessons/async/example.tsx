// #region example
import { songstress } from 'songstress/client'
import {
  Button, Callout, HStack, Skeleton, Stack, Text, useAsync, useEffect,
  useState,
} from 'songstress/ui'

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

// Asks the app what it runs, a moment late so you see it wait. To fail,
// it first runs a command no manifest declares: the app refuses it.
async function load(fail: boolean): Promise<string> {
  await wait(800)
  if (fail) await songstress.commands.execute('no-such-command')
  const info = await songstress.host.info()
  return `API ${info.apiVersion}, on the ${info.side} side`
}

export function Example({ onSettled }: {
  // How Playground hears each load end, and how many you asked for.
  onSettled?: (failed: boolean, asked: number) => void
}) {
  const [ask, setAsk] = useState({ fail: false, asked: 0 })
  const { data, error, loading, reload } = useAsync(() => load(ask.fail), [ask])
  const again = (fail: boolean) => setAsk({ fail, asked: ask.asked + 1 })
  useEffect(() => {
    if (!loading) onSettled?.(error !== undefined, ask.asked)
  }, [loading])
  return (
    <Stack gap="small">
      {loading ? <Skeleton shape="text" count={1} />
        : error ? <Callout tone="danger" title="It did not load"
          text={String((error as Error).message)}
          buttonTitle="Try again" onPress={reload} />
          : <Text>{data}</Text>}
      <HStack gap="small" wrap>
        <Button title="Load" icon="refresh" onPress={() => again(false)} />
        <Button title="Fail on purpose" emphasis="quiet"
          onPress={() => again(true)} />
      </HStack>
    </Stack>
  )
}
// #endregion
