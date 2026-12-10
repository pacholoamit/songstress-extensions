// What `songstress check` warns of beside the newer fields and calls: code
// that draws the player with songstress/ui's `usePlayer` while the manifest
// lists none of the client hooks it listens on. A hook the manifest does not
// list is never delivered, so the component would show the player's state
// once and never follow it: a warning where it would bite, as each hook keeps
// the permission and the yes it needs.

import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import type { Finding } from './check.ts'
import { sourcesOf } from './installed.ts'
import { withoutComments } from './source.ts'

/** The client hooks usePlayer listens on. */
const PLAYER_HOOKS = ['onPlay', 'onPause', 'onTrackChange', 'onSeek', 'onProgress', 'onVolumeChange']

/** A call of usePlayer, not a property or a name that ends in it. */
const USES_PLAYER = /(?<![\w$.])usePlayer\s*\(/

/** A warning at the first call of usePlayer, when the manifest lists none of its hooks under hooks.client. */
export async function playerUnheard(folder: string, manifest: object): Promise<Finding[]> {
  const listed = (manifest as { hooks?: { client?: readonly string[] } }).hooks?.client ?? []
  if (PLAYER_HOOKS.some((hook) => listed.includes(hook))) return []
  for (const file of await sourcesOf(folder, false)) {
    const text = await readFile(file, 'utf8')
    const at = withoutComments(file, text).search(USES_PLAYER)
    if (at < 0) continue
    const line = text.slice(0, at).split('\n').length
    const message = `usePlayer follows the player through the client hooks, and the manifest lists none of them under hooks.client: it would show the state once and never follow it. List those it needs: ${PLAYER_HOOKS.join(', ')} (with the listening.read permission).`
    return [{ code: 'PLAYER_HOOKS_UNLISTED', pointer: `${relative(folder, file)}:${line}`, message }]
  }
  return []
}
