// #region example
import type { Action } from 'songstress/client'
import {
  MAX_COLOR_LENGTH, normalizeColor, parseColor, THEME_TOKENS,
  TRANSLUCENT_TOKENS, type ThemeToken,
} from 'songstress/theme'
import { Select, Stack, Text, TextInput, useState } from 'songstress/ui'

export interface Read {
  form: string
  refused: boolean
}

const TOKENS = THEME_TOKENS.map((name) => ({ value: name, title: name }))
const formOf = (text: string) =>
  text.trim().startsWith('#') ? 'hex' : text.trim().slice(0, 3)

export function Example({ onRead }: {
  onRead?: (read: Read) => Action | void
}) {
  const [token, setToken] = useState<ThemeToken>('accent')
  const [text, setText] = useState('')
  const [said, setSaid] = useState('Write a colour, then press Return')
  const read = (value: string) => {
    const color = parseColor(value)
    // Only border and surface.hover may be seen through.
    const clear = (TRANSLUCENT_TOKENS as readonly string[]).includes(token)
    const refused = !color || (color.alpha < 1 && !clear)
    setSaid(!color ? 'Refused: not a colour a theme writes'
      : refused ? `Refused: ${token} may not be translucent`
      : `Read as ${normalizeColor(value)}`)
    return onRead?.({ form: formOf(value), refused })
  }
  return (
    <Stack gap="small">
      <Select label="Token" value={token} options={TOKENS}
        onChange={(value) => setToken(value as ThemeToken)} />
      <TextInput label="A colour" value={text} placeholder="#3dd6c6"
        maxLength={MAX_COLOR_LENGTH} onChange={setText} onSubmit={read} />
      <Text>{said}</Text>
    </Stack>
  )
}
// #endregion
