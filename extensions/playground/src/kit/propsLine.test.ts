import { expect, it } from 'vitest'
import { propsLine } from './propsLine'

// The line under a lesson's knobs says what was set, every value of it.

it('writes a string in quotes, a number in braces, and true as the bare name', () => {
  expect(propsLine('Button', { emphasis: 'quiet', busy: true })).toBe('<Button emphasis="quiet" busy />')
  expect(propsLine('Text', { lines: 2 })).toBe('<Text lines={2} />')
})

it('writes false as set, so a prop whose default is true can be shown off', () => {
  expect(propsLine('Sprite', { loop: false, playing: true })).toBe('<Sprite loop={false} playing />')
  expect(propsLine('Button', { disabled: false })).toBe('<Button disabled={false} />')
})

it('leaves out a prop not set, and keeps the order given', () => {
  expect(propsLine('Progress', { value: undefined, variant: 'ring' })).toBe('<Progress variant="ring" />')
  expect(propsLine('Spacer', {})).toBe('<Spacer />')
  expect(propsLine('HStack', { wrap: false, gap: 'small' })).toBe('<HStack wrap={false} gap="small" />')
})
