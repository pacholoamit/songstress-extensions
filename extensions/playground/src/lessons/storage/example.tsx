// #region example
import type { Action, StoredValue, StoreWrite } from 'songstress/client'
import { songstress } from 'songstress/client'
import {
  Button, HStack, Stack, Text, TextInput, useEffect, useState,
} from 'songstress/ui'

const LINE = 'sandbox/line' // this lesson's keys are under "sandbox/"
export function Example({ onWrite }: {
  onWrite?: (write: StoreWrite) => Action | void
}) {
  const [draft, setDraft] = useState('')
  const [read, setRead] = useState<StoredValue<string>>({ revision: 0 })
  const [before, setBefore] = useState<number | null>(null)
  const [answer, setAnswer] = useState('Nothing written yet')
  const look = async () => setRead(await songstress.storage.read(LINE))
  useEffect(() => {
    look()
    // Told of each write to your keys, made here or anywhere else.
    const told = songstress.storage.onChange(() => look())
    return () => told.dispose()
  }, [])
  // Kept only while the key is still at the revision given.
  const write = async (on: number) => {
    const done = await songstress.storage.set(LINE, draft, { ifRevision: on })
    if (done?.written) setBefore(on)
    if (done) setAnswer(answerOf(done))
    await look()
    return done && onWrite?.(done)
  }
  return (
    <Stack gap="small">
      <TextInput label="A line to keep" value={draft} onChange={setDraft}
        onSubmit={() => write(read.revision)} />
      <Text>{`Read "${read.value ?? ''}" at revision ${read.revision}`}</Text>
      <Text>{answer}</Text>
      <HStack gap="small" wrap>
        <Button title="Write again on the revision before"
          emphasis="secondary" disabled={before === null}
          onPress={() => write(before ?? 0)} />
        <Button title="Forget my sandbox keys" emphasis="quiet"
          onPress={{ type: 'invoke', command: 'storage-forget' }} />
      </HStack>
    </Stack>
  )
}
// #endregion

/** What a write came to, in words. */
function answerOf(write: StoreWrite): string {
  return write.written ? `Kept at revision ${write.revision}` : `Refused: it is at revision ${write.revision}, holding "${String(write.value ?? '')}"`
}
