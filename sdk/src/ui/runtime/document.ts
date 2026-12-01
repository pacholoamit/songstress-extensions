// The document Preact renders into: no DOM, no attributes, no events, no
// styles. A node keeps its links, so an insert and a remove are constant
// time, and an element ONE property, `p`: the whole of its node's wire props
// (an object prop on an element bypasses every DOM convention of Preact's:
// `on*` listeners, `value`, `checked`, `false` as "remove"). Preact makes
// nodes from the parent's own `ownerDocument`, so no global `document` is
// touched. Any change marks the document dirty.

import type { PreactNode } from './preact'

/** A node of the document: an element (`nodeType` 1) or a text (3). Its
 * links and its two mutations are what Preact asks of a node (PreactNode);
 * the runtime reads the tree back by the links, `p` and `data`. */
export interface DocumentNode extends PreactNode {
  readonly ownerDocument: UiDocument
  readonly nodeType: 1 | 3
  readonly localName: string
  parentNode: DocumentNode | null
  firstChild: DocumentNode | null
  lastChild: DocumentNode | null
  nextSibling: DocumentNode | null
  previousSibling: DocumentNode | null
  /** An element's wire props: an accessor, so that `'p' in node` holds and
   * Preact sets it as a property. */
  p: Record<string, unknown> | undefined
  /** A text node's text. */
  data: string
  insertBefore(node: DocumentNode, reference: DocumentNode | null): DocumentNode
  remove(): void
}

/** A document and its one container, which Preact renders into. */
export interface UiDocument {
  /** Something changed since the document was last read. */
  dirty: boolean
  readonly root: DocumentNode
  createElementNS(namespace: string | null, name: string): DocumentNode
  createElement(name: string): DocumentNode
  createTextNode(text: string): DocumentNode
}

/** Takes `node` out of its parent, mending the links around it. */
function unlink(node: DocumentNode): void {
  const parent = node.parentNode
  if (!parent) return
  if (node.previousSibling) node.previousSibling.nextSibling = node.nextSibling
  else parent.firstChild = node.nextSibling
  if (node.nextSibling) node.nextSibling.previousSibling = node.previousSibling
  else parent.lastChild = node.previousSibling
  node.parentNode = node.previousSibling = node.nextSibling = null
  node.ownerDocument.dirty = true
}

/** Puts `node` into `parent` before `reference`, or at the end. */
function link(parent: DocumentNode, node: DocumentNode, reference: DocumentNode | null): DocumentNode {
  unlink(node)
  node.parentNode = parent
  if (reference) {
    node.nextSibling = reference
    node.previousSibling = reference.previousSibling
    if (reference.previousSibling) reference.previousSibling.nextSibling = node
    else parent.firstChild = node
    reference.previousSibling = node
  } else {
    node.previousSibling = parent.lastChild
    if (parent.lastChild) parent.lastChild.nextSibling = node
    else parent.firstChild = node
    parent.lastChild = node
  }
  parent.ownerDocument.dirty = true
  return node
}

function nodeOf(document: UiDocument, nodeType: 1 | 3, localName: string, text = ''): DocumentNode {
  let props: Record<string, unknown> | undefined
  let data = text
  const node: DocumentNode = {
    ownerDocument: document,
    nodeType,
    localName,
    parentNode: null,
    firstChild: null,
    lastChild: null,
    nextSibling: null,
    previousSibling: null,
    get p() {
      return props
    },
    set p(value) {
      props = value
      document.dirty = true
    },
    get data() {
      return data
    },
    set data(value) {
      data = String(value)
      document.dirty = true
    },
    insertBefore: (child, reference) => link(node, child, reference),
    remove: () => unlink(node),
  }
  return node
}

export function createDocument(): UiDocument {
  const document: UiDocument = {
    dirty: false,
    root: undefined as unknown as DocumentNode,
    createElementNS: (_namespace, name) => nodeOf(document, 1, name),
    createElement: (name) => nodeOf(document, 1, name),
    createTextNode: (text) => nodeOf(document, 3, '', text),
  }
  ;(document as { root: DocumentNode }).root = nodeOf(document, 1, '$root')
  return document
}

/** Whether `node` still stands in its document's tree. */
export function attached(node: DocumentNode): boolean {
  let at: DocumentNode | null = node
  while (at && at !== at.ownerDocument.root) at = at.parentNode
  return at !== null
}
