import { songstress } from 'songstress/client'
import { createMockHost, openView } from 'songstress/testing'
import { VIEW_MARKUP, VIEW_TOKENS } from 'songstress/ui'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import html from './scope.html?raw'

// #region example
it('answers the person, the app and Playground', async () => {
  // A mock app, with the server's command stood in for, then the frame,
  // then the view's code, which the frame hands its start.
  const host = createMockHost({ manifest, side: 'client' })
  songstress.commands.register('views-ping', () => ({ value: 1 }))
  const size = { width: 320, height: 240 }
  const view = openView({ html, view: 'scope', size })
  vi.resetModules()
  await import('./scope')
  expect(view.element('size').text).toBe('320 by 240')

  await view.type('name', 'Reyna')
  expect(view.element('hello')).toEqual({ text: 'Hello, Reyna', hidden: false })
  await view.click('ping')
  // Looks again at each change (view.subscribe tells them), at no clock.
  await view.until((now) =>
    now.element('ping').text === 'Playground counted 1')
  await view.send({ type: 'message', data: { posts: 1 } })
  expect(view.element('said').text).toBe('Posted {"posts":1}')
  expect(view.patches).toHaveLength(4)

  // Its canvas draws on the test's context, a frame of 320 by 160.
  const points: number[] = []
  const lineTo = (x: number) => points.push(x)
  const context = { beginPath() {}, stroke() {}, lineTo }
  expect(view.canvases).toEqual(['wave'])
  expect(await view.draw('wave', context)).toBe(true)
  expect(points).toHaveLength(41)
  view.close()
  host.remove()
})

it('holds to what an app keeps of its markup and its theme', () => {
  // The page's own three tags are no part of the view.
  const page = ['html', 'head', 'body']
  const kept = new Set<string>([...page, ...VIEW_MARKUP.elements])
  const tags = [...html.matchAll(/<([a-z][a-z0-9]*)/g)].map((tag) => tag[1])
  expect(tags.filter((tag) => !kept.has(tag ?? ''))).toEqual([])
  const tokens = new Set<string>(VIEW_TOKENS)
  const used = [...html.matchAll(/var\((--[a-z-]+)\)/g)].map((use) => use[1])
  expect(used.filter((token) => !tokens.has(token ?? ''))).toEqual([])
})
// #endregion
