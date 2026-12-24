// The scope view's code: it runs in a worker beside the view's HTML, and
// changes it only by the patches an app allows.

import { drawCanvas, on, songstress, update, type ViewDraw, viewState } from 'songstress/view'

// #region example
// What the app told the view as it opened, and as the theme changes.
const opened = viewState()
let accent = opened.theme.tokens['--songstress-accent'] ?? '#e50043'
update('size', { text: `${opened.size.width} by ${opened.size.height}` })
on('theme', ({ theme }) => {
  accent = theme.tokens['--songstress-accent'] ?? accent
})

// A message of Playground's client code (ui.views.post) raises the wave.
let height = 0.2
on('message', ({ data }) => {
  height = Math.min(0.8, height + 0.2)
  update('said', { text: `Posted ${JSON.stringify(data)}` })
})

// What the person types, and a click that runs a command of Playground's.
on('input', ({ id, value }) => {
  if (id === 'name') {
    update('hello', { text: `Hello, ${value}`, hidden: value === '' })
  }
})
on('click', async ({ id }) => {
  if (id !== 'ping') return
  const pings = await songstress.commands.execute<number>('views-ping')
  update('ping', { text: `Playground counted ${pings ?? 0}` })
})

// A wave on the markup's canvas, for each frame the app shows.
const wave: ViewDraw = (context: OffscreenCanvasRenderingContext2D, frame) => {
  context.strokeStyle = accent
  context.beginPath()
  for (let x = 0; x <= frame.width; x += 8) {
    const turn = x / 24 + frame.time / 500
    context.lineTo(x, (frame.height / 2) * (1 - height * Math.sin(turn)))
  }
  context.stroke()
}
drawCanvas('wave', wave)
// #endregion
