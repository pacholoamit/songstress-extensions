import { dropCanvases, rendered, tick } from '../runtime/canvas'
import { component, host, own } from '../runtime/element'
import { installCanvases } from '../runtime/mounts'
import type { CanvasProps } from './types'

// The canvas runtime is handed to the mounts here, at the top level of the
// module Canvas comes from: a bundle that draws no Canvas carries none of it
// (the package says "sideEffects": false, so an import made only to run a
// module would be dropped).
installCanvases({ tick, rendered, dropCanvases })

/**
 * Pixels the extension's client code draws: a `canvas` node, its `draw`
 * called for each frame the app shows (at most 60 a second, none while it is
 * out of sight). The web, the Windows desktop, the macOS desktop from 13.3 and
 * the Linux desktop with WebKitGTK 2.46 or later draw it; elsewhere the app
 * says what it needs (read `client.capabilities.canvas` and draw something
 * else where it is false).
 * Client code only: the server refuses it.
 * @example
 * ```tsx
 * // tsconfig.json's `types` names "songstress/sandbox/canvas": the drawing types.
 * import { Canvas } from 'songstress/ui'
 *
 * // A dot that crosses the canvas every two seconds.
 * const dot = (
 *   <Canvas
 *     height={80}
 *     description="A dot that moves"
 *     draw={(context, frame) => {
 *       const x = ((frame.time % 2000) / 2000) * frame.width
 *       context.fillStyle = '#e50043'
 *       context.beginPath()
 *       context.arc(x, frame.height / 2, 6, 0, Math.PI * 2)
 *       context.fill()
 *     }}
 *   />
 * )
 * ```
 */
export const Canvas = component<CanvasProps>((props) => host('canvas', own(props)))
