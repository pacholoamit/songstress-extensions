// #region example
import type { Action, IconName, Size, Tone } from 'songstress'
import {
  Badge, Glyph, HStack, ICON_NAMES, isKnownIcon, List, ListItem,
  SearchField, Stack, Text, useState,
} from 'songstress/ui'

const SHOWN = 12

export function Example({ size, tone, onSearch, onCopy }: {
  size: Size
  tone: Tone
  onSearch?: (words: string) => Action | void
  onCopy?: (name: IconName) => void
}) {
  const [words, setWords] = useState('')
  const typed = words.trim().toLowerCase()
  const found = ICON_NAMES.filter((name) => name.includes(typed))
  const known = isKnownIcon(typed)
  const count = `${found.length} of ${ICON_NAMES.length}`
  return (
    <Stack gap="small">
      <HStack gap="small" align="center">
        <SearchField label="Find an icon" placeholder="heart, play, folder"
          value={words} grow
          onChange={(value) => (setWords(value), onSearch?.(value))} />
        <Badge tone={known ? 'success' : 'default'}>
          {known ? 'A name it knows' : count}
        </Badge>
      </HStack>
      <List emptyTitle="No icon has that in its name" emptyIcon="search">
        {found.slice(0, SHOWN).map((name) => (
          <ListItem key={name} id={name} title={name}
            leading={<Glyph name={name} size={size} tone={tone} />}
            onPress={() => (onCopy?.(name), { type: 'copy', text: name })} />
        ))}
      </List>
      {found.length > SHOWN ? (
        <Text style="caption" tone="muted">
          {`${found.length - SHOWN} more. Type to narrow them.`}
        </Text>
      ) : null}
    </Stack>
  )
}
// #endregion
