// songstress/testing's `mount`: one component, or what a function answers,
// mounted as an app mounts a page, a panel or a status item (design section
// 8), with no entry and no manifest. It renders through the same wrapper the
// host is handed (src/host.ts), so a component is mounted exactly as a
// registered renderer's would be.

import type { ClientInfo } from '../api/index'
import { HOST_KEY, presentedRenderer } from '../host'
import type { UiNode } from '../ui/components/types'
import { createMockHost } from './host'
import { mountWith, type Mounted } from './mounted'
import { contextOf, MOUNTING_CLIENT, type Rendered } from './work'

/** How `mount` mounts a component. */
export interface MountOptions<Kind extends keyof Rendered = 'page'> {
  /** What it is drawn as: a page (its blocks a detail screen), a panel or a status item. Left out, a page. */
  kind?: Kind
  /** Where it renders: client code (mounted, functions allowed) or the server (one pass each render; a function
   * handler is refused there, `not-available`). Left out, the client. */
  side?: 'client' | 'server'
  /** The app it stands in, laid over the web drawing the whole vocabulary, running client code, drawing canvases and
   * drawing a server's target again after its command (`redraws`; `{ capabilities: { redraws: false } }`, an app older
   * than API 0.1.17). */
  client?: Partial<ClientInfo>
}

let mounted = 0

/**
 * Mounts a component by itself, with no entry and no manifest, as an app
 * shows a page, a panel or a status item: it keeps its state, renders again
 * when it changes, and a test presses, changes and submits what it holds. A
 * mock host stands in for the host while it is mounted when the test made
 * none (`createMockHost` first, for one with settings, a store or answers).
 * @param node - The component, as an element, or a function that answers what to draw.
 * @param options - Its kind, its side, and the app it stands in.
 * @example
 * ```tsx
 * import { mount } from 'songstress/testing'
 * import { Button, Text, Stack, useState } from 'songstress/ui'
 * import { expect, it } from 'vitest'
 *
 * function Counter() {
 *   const [count, setCount] = useState(0)
 *   return (
 *     <Stack>
 *       <Text>{`Pressed ${count} times`}</Text>
 *       <Button title="Add" onPress={() => setCount((was) => was + 1)} />
 *     </Stack>
 *   )
 * }
 *
 * it('counts', async () => {
 *   const page = await mount(<Counter />)
 *   await page.press('Add')
 *   expect(page.tree).toMatchSnapshot()
 *   await page.unmount()
 * })
 * ```
 */
export async function mount<Kind extends keyof Rendered = 'page'>(node: UiNode | (() => UiNode), options: MountOptions<Kind> = {}): Promise<Mounted<Kind>> {
  const kind = (options.kind ?? 'page') as Kind
  const side = options.side ?? 'client'
  const own = (globalThis as { [HOST_KEY]?: unknown })[HOST_KEY] === undefined ? createMockHost({ side }) : null
  mounted += 1
  const render = presentedRenderer({ kind, id: `mounted-${mounted}`, side }, () => (typeof node === 'function' ? node() : node))
  const client: ClientInfo = { ...MOUNTING_CLIENT, ...options.client, capabilities: { ...MOUNTING_CLIENT.capabilities, ...options.client?.capabilities } }
  return mountWith({ kind, name: `mounted-${mounted}`, render, context: contextOf(kind, client), once: side === 'server', ended: () => own?.remove() })
}
