import { describe, expect, it } from 'vitest'
import { attached, createDocument, type DocumentNode } from './document'

// The document Preact renders into, held to what Preact asks of it: nodes
// made from the parent's own document, inserted before a sibling or at the
// end, moved, removed, and every change marking the document dirty.

const names = (parent: DocumentNode) => {
  const out: string[] = []
  for (let child = parent.firstChild; child; child = child.nextSibling) out.push(child.localName || child.data)
  return out
}

describe('the document', () => {
  it('inserts before a sibling and at the end, keeping every link', () => {
    const document = createDocument()
    const [a, b, c] = ['s-a', 's-b', 's-c'].map((name) => document.createElementNS(null, name))
    document.root.insertBefore(a as DocumentNode, null)
    document.root.insertBefore(c as DocumentNode, null)
    document.root.insertBefore(b as DocumentNode, c as DocumentNode)
    expect(names(document.root)).toEqual(['s-a', 's-b', 's-c'])
    expect([document.root.lastChild, c?.previousSibling, b?.parentNode]).toEqual([c, b, document.root])
  })

  it('moves a node it inserts again, and removes one, marking the document dirty each time', () => {
    const document = createDocument()
    const a = document.createElement('s-a')
    const text = document.createTextNode('words')
    document.root.insertBefore(a, null)
    document.root.insertBefore(text, a)
    expect(names(document.root)).toEqual(['words', 's-a'])
    document.dirty = false
    document.root.insertBefore(text, null)
    expect(names(document.root)).toEqual(['s-a', 'words'])
    expect(document.dirty).toBe(true)
    document.dirty = false
    a.remove()
    expect(names(document.root)).toEqual(['words'])
    expect([document.dirty, attached(a), attached(text)]).toEqual([true, false, true])
  })

  it('marks it dirty when an element’s props or a text change, and keeps both as set', () => {
    const document = createDocument()
    const node = document.createElement('s-text')
    const text = document.createTextNode('a')
    node.p = { text: 'b' }
    expect(document.dirty).toBe(true)
    document.dirty = false
    text.data = 'c'
    expect([document.dirty, node.p, text.data, node.ownerDocument === document]).toEqual([true, { text: 'b' }, 'c', true])
  })
})
