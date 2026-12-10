// The live part: a picture of the device kept in the member's files and drawn
// from there, a note written to a file and read back, and how the store reads
// a name. A picture kept meets the first row; deleting it, the second; a note
// read back, the third.

import type { StoredFile } from 'songstress/client'
import { Button, HStack, Image, Stack, Text, TextInput, useEffect, useState, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { addPicture, checks, forget, NAMES, pictures, writeNote } from './example'
import type { Added } from './server'

export function Practice({ meet }: PracticeProps) {
  const [added] = useStored<Added | null>(scratchKey('files'), null)
  const [kept, setKept] = useState<StoredFile[] | undefined>(undefined)
  const [name, setName] = useState('pets/prince.webp')
  const [note, setNote] = useState<string | null | undefined>(undefined)
  const [deleted, setDeleted] = useState(false)
  const read = async () => setKept(await pictures())
  useEffect(() => {
    void read()
    if (added) meet(0)
  }, [added])
  const [picture] = kept ?? []
  const remove = async () => {
    if (!picture) return undefined
    await forget(picture.name)
    await read()
    setDeleted(true)
    return meet(1)
  }
  const write = async () => {
    setNote(await writeNote('Written by the Files lesson'))
    return meet(2)
  }
  const knobs = <TextInput label="A name to check" value={name} onChange={setName} />
  return (
    <TryIt knobs={knobs}>
      <Stack gap="medium">
        <HStack gap="small" wrap>
          <Button title="Add a picture" icon="image" onPress={addPicture} />
          {picture ? <Button title="Delete it" icon="trash" emphasis="danger" onPress={remove} /> : null}
          <Button title="Write a note" icon="edit" emphasis="quiet" onPress={write} />
        </HStack>
        {picture ? <Image key="picture" source={{ file: picture.name }} description="The picture you added" shape="square" /> : null}
        <Text tone="muted">{picture ? `Kept: ${picture.name}` : deleted ? 'Deleted: no picture kept now' : 'No picture kept now'}</Text>
        {note === undefined ? null : <Text key="note" tone="muted">{note === null ? 'The note was not there' : `Read back: ${note}`}</Text>}
        <Stack gap="xsmall">
          {checks(name).map((line, at) => (
            <Text key={`check-${at + 1}`} style="code">
              {line}
            </Text>
          ))}
          <Text style="caption" tone="muted">{`Endings kept: ${NAMES.join(', ')}`}</Text>
        </Stack>
      </Stack>
    </TryIt>
  )
}
