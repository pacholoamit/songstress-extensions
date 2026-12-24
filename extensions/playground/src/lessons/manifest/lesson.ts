import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'manifest',
  track: 'start',
  title: 'The manifest',
  covers: [
    'manifest:id',
    'manifest:name',
    'manifest:version',
    'manifest:description',
    'validateManifest',
    'parseManifest',
    'MANIFEST_FILE',
    'MANIFEST_SCHEMA',
    'MANIFEST_SCHEMA_ID',
    'MAX_MANIFEST_BYTES',
    'MAX_MANIFEST_DEPTH',
    'UNSAFE_CODE_POINTS',
    'RESERVED_PUBLISHERS',
    'MANIFEST_ERROR_CODES',
    'KEYWORD_CODES',
  ],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'The manifest says who the extension is: an `id`, `publisher.name`, that never changes; the `name` people see; its `version`; and `engines.songstress`, the API versions it runs on.',
    'Its objects are closed: a field the schema does not know is refused, never ignored. `validateManifest` and `parseManifest` run the checks a server runs, and each refusal has a code, a pointer and a sentence.',
    'Edit the fields below. The checks answer as you type.',
  ],
  do: [{ text: 'Make the check fail.' }, { text: 'Make it pass again.' }, { text: 'Find three different codes.', optional: true }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'The manifest', path: '/docs/develop/manifest' },
    { title: 'Every validation code', path: '/docs/develop/validation' },
  ],
  test: [
    { type: 'Id', text: 'ui.night-radio' },
    { expect: 'text', text: 'ID_RESERVED' },
    { type: 'Id', text: 'ana.night-radio' },
    { expect: 'text', text: 'A server installs it' },
    { expect: 'done' },
  ],
}
