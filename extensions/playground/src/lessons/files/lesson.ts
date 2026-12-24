import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'files',
  track: 'data',
  title: 'Files',
  covers: [
    'storage.files.list',
    'storage.files.read',
    'storage.files.write',
    'storage.files.delete',
    'action:upload',
    'STORED_FILE_TYPES',
    'storedFileType',
    'imageFileName',
    'uploadFolder',
  ],
  needs: ['storage'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    '`storage.files` keeps files beside the store, under `storage`: each member’s part, and the extension’s own. A file is what its name says: PNG, JPEG and WebP pictures, JSON, and text. A part holds 16 MiB and 100 files.',
    'The `upload` action has the app ask for a file, keep it, and run your command with its name. A picture kept is drawn as `{ file }`, to its member alone. Server code names the part: `{ userId }`, or `{ everyone: true }` for the extension’s own.',
  ],
  do: [
    { text: 'Add a picture from your device.' },
    { text: 'See it drawn, then delete it.' },
    { text: 'Write a note to a file, and read it.', optional: true },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Files and uploads', path: '/docs/develop/data#files-and-uploads' },
    { title: 'Asking', path: '/docs/develop/interface#asking' },
  ],
  test: [
    { press: 'Add a picture' },
    { upload: 'Reyna.png' },
    { expect: 'text', text: 'Kept: playground/files/reyna.png' },
    { press: 'Delete it' },
    { expect: 'text', text: 'Deleted: no picture kept now' },
    { expect: 'done' },
  ],
}
