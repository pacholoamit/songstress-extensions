import type { MockHost } from 'songstress/testing'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { GUIDES } from '../../lessons/guides'
import { COURSE } from '../course'
import { guideContext, serverHost } from '../testing'

// A Songstress server answers `storage.get` of a key nothing was set under
// with null, where the mock answers undefined (seen on a real server: the
// guide's Server hooks lesson failed to draw, "cannot read property 'some'
// of null", until the member had been heard once). So every lesson the guide
// runs live is drawn here with the server's answer, before anything is kept.

describe('the guide before a lesson has kept anything, on a server that answers null', () => {
  let host: MockHost

  beforeAll(async () => {
    vi.resetModules()
    // Nothing kept yet: the server's answer to every key.
    host = await serverHost({ answers: { 'storage.get': () => null } })
  })
  afterAll(() => host.remove())

  for (const lesson of COURSE.filter((one) => GUIDES[one.id])) {
    it(`${lesson.id}: drawn, its live part with nothing kept`, async () => {
      const page = await host.mount('page', 'guide-lesson', guideContext(lesson.id))
      expect(page.error).toBeUndefined()
      expect(page.tree).toMatchObject({ ok: true })
      await page.unmount()
    })
  }
})
