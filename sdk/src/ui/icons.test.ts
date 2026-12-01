import { expect, it } from 'vitest'
import type { IconName } from '../api/index'
import { ICON_NAMES, isKnownIcon, type KnownIconName } from './icons'

it('names each icon once, in order, in the form of an id', () => {
  expect([...ICON_NAMES].sort()).toEqual([...ICON_NAMES])
  expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length)
  for (const name of ICON_NAMES) expect(name).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
})

it('tells a name of the set from any other', () => {
  expect(ICON_NAMES.every(isKnownIcon)).toBe(true)
  for (const other of ['unicorn', 'Heart', '', undefined, 3]) expect(isKnownIcon(other)).toBe(false)
})

it('types an icon as any name, with the set offered first', () => {
  const known: IconName = 'heart' satisfies KnownIconName
  const other: IconName = 'a-name-of-my-own'
  expect([known, other]).toHaveLength(2)
})
