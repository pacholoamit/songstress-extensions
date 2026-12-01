import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { nodesOf, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app: its steps are the
// ones the web app's and the phones' tests take too.

let host: MockHost

async function start(made: MockHost = clientHost()) {
  host = made
  vi.resetModules()
  await import('../../client')
}

beforeEach(() => start())
afterEach(() => host.remove())

const picture = (tree: unknown) => nodesOf(tree).find((node) => node.type === 'image')

it('is done once the picture came from each source and took each shape', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('images'))
  await walk(page, lesson.test, { host })
  expect(picture(page.tree)).toMatchObject({ source: { file: 'playground/picture.webp' }, shape: 'circle' })
  expect(wordsOf(page.tree)).toContain('As set now: <Image source={{"file":"playground/picture.webp"}} shape="circle" />')
  await page.unmount()
})

it('draws the package\'s own picture, declared in the manifest, and the empty state while nothing plays, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('images', PHONE))
  expect(picture(page.tree)).toMatchObject({ source: { asset: 'src/lessons/images/glass.webp' }, shape: 'wide' })
  expect(manifest.contributes.assets).toContainEqual({ path: 'src/lessons/images/glass.webp', width: 1500, height: 500 })
  expect(wordsOf(page.tree)).toContain('No album to show')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('draws the cover of the album playing, as Playground follows what the member plays', async () => {
  host.remove()
  const song = { id: 's1', title: 'Blue in Green', albumId: 'al-1', album: 'Kind of Blue', artistId: 'ar-1', artist: 'Miles Davis', durationS: 337 }
  await start(createMockHost({ manifest, side: 'client', player: { queue: [song as never], index: 0, playing: true } }))
  const page = await host.mount('page', 'lesson', lessonContext('images'))
  await vi.waitFor(() => expect(nodesOf(page.tree).find((node) => node.type === 'cover')).toMatchObject({ of: 'album', id: 'al-1', size: 'large' }))
  await page.unmount()
})
