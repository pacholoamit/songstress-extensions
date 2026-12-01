// The live part: a small manifest the person edits, checked on every change
// by the validator a server runs. Making it fail, then pass again, is the
// lesson; the codes seen are kept under the third row.

import {
  KEYWORD_CODES,
  MANIFEST_ERROR_CODES,
  MANIFEST_SCHEMA,
  RESERVED_PUBLISHERS,
  UNSAFE_CODE_POINTS,
} from 'songstress/manifest'
import { Switch, Text, TextInput, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Fields, issuesOf } from './example'

/** U+202E turns the text after it around; it is one of the characters the checks refuse. */
export const HIDDEN = String.fromCodePoint(0x202e)
const refused = UNSAFE_CODE_POINTS.some(([from, to]) => from <= 0x202e && 0x202e <= to)

const START: Fields = { id: 'you.night-radio', name: 'Night Radio', version: '0.1.0', engines: '^0.1.0' }
const CODES = Object.keys(MANIFEST_ERROR_CODES).length
const FIELDS = Object.keys((MANIFEST_SCHEMA as { properties: object }).properties).length

export function Practice({ meet, note, met }: PracticeProps) {
  const [fields, setFields] = useState<Fields>(START)
  const [hidden, setHidden] = useState(false)
  const [seen, setSeen] = useState<readonly string[]>([])
  const shown = { ...fields, name: hidden ? `${fields.name}${HIDDEN}` : fields.name }

  const edit = (next: Fields, hide: boolean) => {
    setFields(next)
    setHidden(hide)
    const codes = issuesOf({ ...next, name: hide ? `${next.name}${HIDDEN}` : next.name }).map((issue) => issue.code)
    const now = [...new Set([...seen, ...codes])]
    setSeen(now)
    note(2, now.length === 0 ? '' : `Seen: ${now.join(', ')}`)
    if (codes.length > 0) {
      const failed = meet(0)
      return now.length >= 3 ? (meet(2) ?? failed) : failed
    }
    return met.includes(0) ? meet(1) : undefined
  }
  const field = (key: keyof Fields, label: string, help: string) => (
    <TextInput label={label} value={fields[key]} help={help} onChange={(value) => edit({ ...fields, [key]: value }, hidden)} />
  )

  const knobs = (
    <>
      {field('id', 'Id', `publisher.name. Kept for the API: ${RESERVED_PUBLISHERS.slice(0, 4).join(', ')} and more`)}
      {field('name', 'Name', 'What people see, 50 characters at most')}
      {field('version', 'Version', 'A semantic version, like 1.4.0')}
      {field('engines', 'API range', 'engines.songstress, like ^0.1.0')}
      {refused ? <Switch label="Hide a character in the name" value={hidden} onChange={(value) => edit(fields, value)} /> : null}
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Example fields={shown} />
      <Text style="caption" tone="muted">{`The schema has ${FIELDS} fields at its top. Each of its rules answers a code of its own (a pattern, ${KEYWORD_CODES.pattern}), among the ${CODES} the checks give.`}</Text>
    </TryIt>
  )
}
