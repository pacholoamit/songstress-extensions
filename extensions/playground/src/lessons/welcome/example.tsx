// #region example
import type { Action } from 'songstress/client'
import { Segmented, Stack, Text, useState } from 'songstress/ui'
import manifest from '../../../songstress.json'

// Three parts of Playground's own manifest, read from the file itself.
const { id, name, version, engines, entry, contributes } = manifest
const { pages } = contributes
const PARTS = {
  identity: { title: 'What it is', shows: { id, name, version, engines } },
  code: { title: 'Where code runs', shows: { entry } },
  adds: { title: 'What it adds', shows: { contributes: { pages } } },
}
export type Part = keyof typeof PARTS
const OPTIONS = Object.entries(PARTS).map(([value, part]) => ({
  value,
  title: part.title,
}))

// onOpen is how Playground hears which part you opened.
export function Example({ onOpen }: {
  onOpen?: (part: Part) => Action | void
}) {
  const [part, setPart] = useState<Part>('identity')
  const open = (value: string) => {
    setPart(value as Part)
    return onOpen?.(value as Part)
  }
  return (
    <Stack gap="small">
      <Segmented label="Part of the manifest" options={OPTIONS}
        value={part} onChange={open} />
      <Text style="code">{JSON.stringify(PARTS[part].shows, null, 2)}</Text>
    </Stack>
  )
}
// #endregion
