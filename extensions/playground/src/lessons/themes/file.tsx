// #region example
import {
  MAX_THEME_FILE_BYTES, parseThemeFile, THEME_APPEARANCES,
  THEME_FILE_SCHEMA_ID,
} from 'songstress/manifest'
import { normalizeLook } from 'songstress/theme'
import { List, ListItem } from 'songstress/ui'
import file from './playground.json'

// The theme file, read as the server reads it at install. Tools check one
// against THEME_FILE_SCHEMA, whose address is THEME_FILE_SCHEMA_ID.
const text = JSON.stringify(file)
const read = parseThemeFile(text, 'both')
// A look in its one form: each colour as #rrggbb.
const dark = normalizeLook(file.dark)

export function TheFile() {
  return (
    <List title="Its theme file">
      <ListItem id="read" title={read.valid ? 'Valid'
        : read.issues.map((issue) => issue.code).join(', ')}
        subtitle={`${text.length} of ${MAX_THEME_FILE_BYTES} bytes`} />
      <ListItem id="schema" title="Its $schema"
        subtitle={file.$schema === THEME_FILE_SCHEMA_ID ? 'The theme schema'
          : 'Another'} />
      <ListItem id="dark" title="The dark look’s colours"
        subtitle={Object.values(dark?.colors ?? {}).join(' ')} />
      <ListItem id="appearances" title="An appearance is one of"
        subtitle={THEME_APPEARANCES.join(', ')} />
    </List>
  )
}
// #endregion
