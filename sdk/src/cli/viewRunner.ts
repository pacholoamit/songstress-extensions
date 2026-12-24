// The runner `songstress build` puts in every in-app view's file, so the same
// file works opened in a browser, apart from Songstress (on a phone, the
// macOS and Linux desktops, Safari, Firefox): it does there what the app's frame
// does inside the app (the view's code in a worker, its patches applied by id,
// the person's events and a canvas's ticks handed to it), with a host whose
// every call answers not-available (SPEC.md section 10, "Views"). Inside the
// app it never runs: the app takes out every script of the file's.
//
// It is the text of a script, ES2020, kept small; viewRunner.test.ts runs it
// against a document of its own.

export const VIEW_RUNNER = `(() => {
  'use strict'
  const me = document.currentScript
  const code = document.querySelector('script[type="songstress/view"]')
  if (!code || typeof Worker !== 'function') return
  const host = 'Object.defineProperty(globalThis, Symbol.for("songstress.host"), { value: { call: () => Promise.reject(Object.assign(new Error("not-available: this view is open in a browser, apart from Songstress"), { name: "SongstressError", code: "not-available" })) } });\\n'
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const theme = () => ({ mode: dark.matches ? 'dark' : 'light', tokens: {} })
  const size = () => ({ width: innerWidth, height: innerHeight })
  const start = { t: 'view', view: (me && me.dataset.view) || '', params: Object.fromEntries(new URLSearchParams(location.search)), size: size(), theme: theme(), reducedMotion: still.matches, canvas: typeof OffscreenCanvas === 'function' }
  const left = 'Object.defineProperty(globalThis, Symbol.for("songstress.view.start"), { value: JSON.parse(' + JSON.stringify(JSON.stringify(start)) + ') });\\n'
  const worker = new Worker(URL.createObjectURL(new Blob([host + left + code.textContent], { type: 'text/javascript' })))
  const byId = (id) => document.getElementById(id)
  const send = (message, transfer) => worker.postMessage(message, transfer || [])
  const event = (detail) => send({ t: 'event', event: detail })
  send(start)
  const canvases = new Map()
  const apply = (element, field, value) => {
    if (!element) return
    if (field === 'text') element.textContent = value
    else if (field === 'class') element.className = value
    else if (field === 'hidden') element.hidden = value
    else if (field === 'value' && typeof value === 'boolean') element.checked = value
    else if (field === 'value') element.value = String(value)
  }
  worker.onmessage = ({ data }) => {
    if (!data || typeof data !== 'object') return
    if (data.t === 'patch' && Array.isArray(data.ops)) for (const [id, field, value] of data.ops) apply(byId(id), field, value)
    else if (data.t === 'canvas' && data.off) canvases.delete(data.id)
    else if (data.t === 'canvas') canvases.set(data.id, { tick: 0, asked: 0, pointer: data.pointer === true })
    else if (data.t === 'frame') {
      const held = canvases.get(data.canvas)
      const element = byId(data.canvas)
      if (held) held.asked = 0
      if (element && element.getContext) element.getContext('bitmaprenderer').transferFromImageBitmap(data.bitmap)
      else if (data.bitmap && data.bitmap.close) data.bitmap.close()
    }
  }
  const owner = (node) => (node && node.closest ? node.closest('[id]') : null)
  addEventListener('click', (e) => { const found = owner(e.target); if (found) event({ type: 'click', id: found.id, x: e.clientX, y: e.clientY }) }, true)
  for (const type of ['input', 'change']) {
    addEventListener(type, (e) => {
      const field = e.target
      if (!field || !field.id) return
      const checks = field.type === 'checkbox' || field.type === 'radio'
      event(Object.assign({ type, id: field.id, value: String(field.value == null ? '' : field.value) }, checks ? { checked: field.checked } : {}))
    }, true)
  }
  addEventListener('submit', (e) => { e.preventDefault(); if (e.target && e.target.id) event({ type: 'submit', id: e.target.id }) }, true)
  for (const kind of ['down', 'up']) {
    addEventListener('key' + kind, (e) => {
      const at = document.activeElement
      event({ type: 'key', kind, id: (at && at.id) || undefined, key: e.key, code: e.code, alt: e.altKey, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey, repeat: e.repeat })
    }, true)
  }
  const pointers = { pointerdown: 'down', pointermove: 'move', pointerup: 'up', pointercancel: 'cancel', pointerover: 'enter', pointerout: 'leave' }
  for (const [name, kind] of Object.entries(pointers)) {
    addEventListener(name, (e) => {
      const held = e.target && canvases.get(e.target.id)
      if (!held || !held.pointer) return
      const box = e.target.getBoundingClientRect()
      event({ type: 'pointer', id: e.target.id, kind, x: e.clientX - box.left, y: e.clientY - box.top, buttons: e.buttons, pointer: e.pointerType || 'mouse' })
    }, true)
  }
  addEventListener('resize', () => event(Object.assign({ type: 'resize' }, size())))
  dark.addEventListener('change', () => event({ type: 'theme', theme: theme() }))
  still.addEventListener('change', () => event({ type: 'motion', reduced: still.matches }))
  const began = performance.now()
  const frame = (now) => {
    for (const [id, held] of canvases) {
      const element = byId(id)
      if (!element || (held.asked && now - held.asked < 250)) continue
      held.asked = now
      held.tick += 1
      send({ t: 'tick', canvas: id, tick: held.tick, frame: { width: element.clientWidth || element.width, height: element.clientHeight || element.height, pixelRatio: Math.min(devicePixelRatio || 1, 2), time: now - began } })
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
})()`
