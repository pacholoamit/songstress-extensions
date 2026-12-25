import { expect, it } from 'vitest'
import { valuesReachedFrom } from '../test/imports'

/** The reader's files: what an app takes of the SDK. */
const READER = [
  'paths.ts',
  'ui/actions.ts',
  'ui/blocks.ts',
  'ui/caps.ts',
  'ui/collections.ts',
  'ui/controls.ts',
  'ui/files.ts',
  'ui/icons.ts',
  'ui/json.ts',
  'ui/media.ts',
  'ui/protocol.ts',
  'ui/read.ts',
  'ui/reader.ts',
  'ui/setting.ts',
  'ui/sprite.ts',
  'ui/surface.ts',
  'ui/tokens.ts',
  'ui/tree.ts',
  'ui/viewContract.ts',
]

it('is an entry of its own, songstress/ui/reader, that reaches nothing but the reader', () => {
  // An app's bundler that does not tree-shake (Metro) takes whatever the entry reaches: never the validator, its
  // schemas, the host's bridge or the component runtime. Its types are the API's, and leave nothing in a bundle.
  expect(valuesReachedFrom(new URL('./reader.ts', import.meta.url))).toEqual(READER)
})

it('keeps the reader side clear of the component runtime and of Preact', () => {
  const reached = valuesReachedFrom(new URL('./reader.ts', import.meta.url))
  expect(reached.filter((file) => file.startsWith('ui/runtime/') || file.startsWith('ui/components/') || file.startsWith('preact'))).toEqual([])
})

it('is all of songstress/ui too, with the components and their runtime, and nothing of the API’s tables', () => {
  const reached = valuesReachedFrom(new URL('../ui.ts', import.meta.url))
  expect(reached.filter((file) => !READER.includes(file))).toEqual([
    'api/common.ts',
    'mergePatch.ts',
    'preact',
    'preact/hooks',
    'ui.ts',
    'ui/components/canvas.ts',
    'ui/components/collections.ts',
    'ui/components/content.ts',
    'ui/components/controls.ts',
    'ui/components/layout.ts',
    'ui/components/library.ts',
    'ui/hooks.ts',
    'ui/runtime/bridge.ts',
    'ui/runtime/canvas.ts',
    'ui/runtime/children.ts',
    'ui/runtime/document.ts',
    'ui/runtime/element.ts',
    'ui/runtime/globals.ts',
    'ui/runtime/mounts.ts',
    'ui/runtime/preact.js',
    'ui/runtime/readback.ts',
    'ui/runtime/schedule.ts',
    'ui/runtime/unnamed.ts',
    'ui/runtime/zustand.js',
    'ui/stores.ts',
    'zustand/vanilla',
    'zustand/vanilla/shallow',
  ])
})

it.each(['index.ts', 'server.ts', 'client.ts'])('leaves the runtime out of %s: an extension that draws no JSX carries none of it', (entry) => {
  const reached = valuesReachedFrom(new URL(`../${entry}`, import.meta.url))
  expect(reached.filter((file) => file.startsWith('ui/runtime/') || file.startsWith('ui/components/') || file.startsWith('preact') || file.startsWith('zustand'))).toEqual([])
})
