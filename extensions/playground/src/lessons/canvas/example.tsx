import { Canvas, type CanvasFrame, type CanvasPointer, useRef } from 'songstress/ui'

/** A tap on the canvas, and the frame it first showed in. */
export interface Tap {
  x: number
  y: number
  from?: number
}

/** How far a tap's ring has gone, from 0 when it lands to 1 when it is gone. */
export function age(tap: Tap, frame: CanvasFrame): number {
  tap.from ??= frame.time
  return (frame.time - tap.from) / 1200
}

// #region example
// The last six taps, kept in a ref: a draw reads them, never renders.
export function useTaps(onTap: () => void) {
  const taps = useRef<Tap[]>([])
  const onPointer = ({ kind, x, y }: CanvasPointer) => {
    if (kind !== 'down') return
    taps.current = [...taps.current.slice(-5), { x, y }]
    onTap()
  }
  return { taps, onPointer }
}

// draw is called for each frame the app shows, in Playground's worker, on
// a canvas cleared for it: draw the whole picture each time.
export function Example({ onTap }: { onTap: () => void }) {
  const { taps, onPointer } = useTaps(onTap)
  return (
    <Canvas height={160} description="Rings that grow where you tap"
      onPointer={onPointer} draw={(context, frame) => {
        context.strokeStyle = '#e50043'
        context.lineWidth = 2
        for (const tap of taps.current) {
          const gone = age(tap, frame)
          if (gone >= 1) continue
          context.globalAlpha = 1 - gone
          context.beginPath()
          context.arc(tap.x, tap.y, 6 + gone * 70, 0, Math.PI * 2)
          context.stroke()
        }
      }} />
  )
}
// #endregion
