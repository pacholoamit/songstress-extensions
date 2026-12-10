import { Canvas } from 'songstress/ui'
import { age, useTaps } from './example'

// #region example
// The same taps on a WebGL 2 context: a square for each, shrinking. WebGL
// counts in pixels from the bottom left, so points are turned into them.
export function WebGlExample({ onTap }: { onTap: () => void }) {
  const { taps, onPointer } = useTaps(onTap)
  return (
    <Canvas context="webgl2" height={160}
      description="Squares that shrink where you tap"
      onPointer={onPointer} draw={(gl, frame) => {
        const ratio = frame.pixelRatio
        gl.enable(gl.SCISSOR_TEST)
        gl.clearColor(0.9, 0, 0.26, 1)
        for (const tap of taps.current) {
          const gone = age(tap, frame)
          if (gone >= 1) continue
          const side = (1 - gone) * 40 * ratio
          gl.scissor(tap.x * ratio - side / 2,
            (frame.height - tap.y) * ratio - side / 2, side, side)
          gl.clear(gl.COLOR_BUFFER_BIT)
        }
      }} />
  )
}
// #endregion
